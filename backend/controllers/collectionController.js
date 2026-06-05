// Collection Controller

const Collection = require('../models/Collection');
const Request = require('../models/Request');
const Folder = require('../models/Folder');
const { validateObjectId } = require('../utils/validation');

const getCollections = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    const collections = await Collection.find({
      workspaceId: workspaceId,
      createdBy: req.user._id,
    }).sort({ createdAt: -1 });
    res.json(collections);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createCollection = async (req, res) => {
  try {
    const { name, workspaceId } = req.body;
    if (!name || !workspaceId) {
      return res.status(400).json({ message: 'Name and workspaceId are required' });
    }

    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    const collection = new Collection({
      name,
      workspaceId,
      createdBy: req.user._id,
    });

    const createdCollection = await collection.save();
    res.status(201).json(createdCollection);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateCollection = async (req, res) => {
  try {
    const { name } = req.body;
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Collection ID format' });
    }

    const collection = await Collection.findById(id);

    if (collection) {
      if (collection.createdBy.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized to update this collection' });
      }

      collection.name = name || collection.name;
      const updatedCollection = await collection.save();
      res.json(updatedCollection);
    } else {
      res.status(404).json({ message: 'Collection not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteCollection = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Collection ID format' });
    }

    const collection = await Collection.findById(id);

    if (collection) {
      if (collection.createdBy.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized to delete this collection' });
      }

      // Cascade delete folders and requests in this collection
      await Request.deleteMany({ collectionId: id, createdBy: req.user._id });
      await Folder.deleteMany({ collectionId: id, createdBy: req.user._id });
      await collection.deleteOne();
      res.json({ message: 'Collection and nested resources removed successfully' });
    } else {
      res.status(404).json({ message: 'Collection not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const importCollection = async (req, res) => {
  try {
    const { workspaceId } = req.body;
    if (!workspaceId) return res.status(400).json({ message: 'Workspace ID required' });
    
    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }
    
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    let parsedData;
    try {
      parsedData = JSON.parse(req.file.buffer.toString());
    } catch (e) {
      return res.status(400).json({ message: 'Invalid JSON file' });
    }

    const collectionName = parsedData?.info?.name || 'Imported Collection';
    
    // Create Collection
    const collection = new Collection({
      name: collectionName,
      workspaceId,
      createdBy: req.user._id,
    });
    const createdCollection = await collection.save();

    // Parse Items (Requests)
    const items = parsedData.item || [];
    const createRequestsRecursive = async (itemsList, parentFolderId = null) => {
      for (const item of itemsList) {
        if (item.item) {
          // It's a folder, create it in DB
          const folder = new Folder({
            name: item.name,
            collectionId: createdCollection._id,
            workspaceId,
            parentFolderId: parentFolderId || null,
            createdBy: req.user._id,
          });
          const savedFolder = await folder.save();
          // Recurse with folder ID as parent
          await createRequestsRecursive(item.item, savedFolder._id);
        } else if (item.request) {
          // It's a request
          let method = item.request.method || 'GET';
          let url = '';
          if (typeof item.request.url === 'string') url = item.request.url;
          else if (item.request.url?.raw) url = item.request.url.raw;

          // Headers
          let headers = [];
          if (Array.isArray(item.request.header)) {
            headers = item.request.header.map(h => ({
              key: h.key,
              value: h.value,
              description: h.description || '',
              enabled: h.disabled !== true
            }));
          }

          // Query Params
          let queryParams = [];
          if (item.request.url?.query && Array.isArray(item.request.url.query)) {
            queryParams = item.request.url.query.map(q => ({
              key: q.key,
              value: q.value || '',
              description: q.description || '',
              enabled: q.disabled !== true
            }));
          }

          // Body
          let bodyType = 'none';
          let body = '';
          let formData = [];
          let urlencoded = [];

          if (item.request.body) {
            const mode = item.request.body.mode;
            if (mode === 'raw') {
              bodyType = 'raw';
              body = item.request.body.raw || '';
              // Attempt to detect json
              try { JSON.parse(body); bodyType = 'json'; } catch(e){}
            } else if (mode === 'formdata') {
              bodyType = 'form-data';
              if (Array.isArray(item.request.body.formdata)) {
                formData = item.request.body.formdata.map(fd => ({
                  key: fd.key,
                  value: fd.value || '',
                  type: fd.type || 'text',
                  enabled: fd.disabled !== true
                }));
              }
            } else if (mode === 'urlencoded') {
              bodyType = 'urlencoded';
              if (Array.isArray(item.request.body.urlencoded)) {
                urlencoded = item.request.body.urlencoded.map(ue => ({
                  key: ue.key,
                  value: ue.value || '',
                  enabled: ue.disabled !== true
                }));
              }
            }
          }

          const requestDoc = new Request({
            name: item.name,
            method,
            url,
            auth: { type: 'none' }, // Simple import ignores auth for now
            headers,
            queryParams,
            bodyType,
            body,
            formData,
            urlencoded,
            collectionId: createdCollection._id,
            folderId: parentFolderId || null,
            createdBy: req.user._id
          });
          await requestDoc.save();
        }
      }
    };

    await createRequestsRecursive(items, null);

    res.status(201).json({ message: 'Collection imported successfully', collection: createdCollection });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getCollections,
  createCollection,
  updateCollection,
  deleteCollection,
  importCollection
};
