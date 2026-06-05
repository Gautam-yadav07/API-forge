// Request Controller

const Request = require('../models/Request');
const { validateObjectId } = require('../utils/validation');

const getRequests = async (req, res) => {
  try {
    const { collectionId } = req.params;
    if (!validateObjectId(collectionId)) {
      return res.status(400).json({ message: 'Invalid Collection ID format' });
    }

    const requests = await Request.find({
      collectionId: collectionId,
      createdBy: req.user._id,
    }).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createRequest = async (req, res) => {
  try {
    const { 
      name, method, url, auth, headers, queryParams, 
      bodyType, body, formData, urlencoded, collectionId, folderId 
    } = req.body;

    if (!name || !method || url === undefined || url === null || !collectionId) {
      return res.status(400).json({ message: 'Name, method, url, and collectionId are required' });
    }

    if (!validateObjectId(collectionId)) {
      return res.status(400).json({ message: 'Invalid Collection ID format' });
    }

    if (folderId && !validateObjectId(folderId)) {
      return res.status(400).json({ message: 'Invalid Folder ID format' });
    }

    const request = new Request({
      name,
      method,
      url,
      auth: auth || { type: 'none' },
      headers: headers || [],
      queryParams: queryParams || [],
      bodyType: bodyType || 'none',
      body: body || '',
      formData: formData || [],
      urlencoded: urlencoded || [],
      collectionId,
      folderId: folderId || null,
      createdBy: req.user._id,
    });

    const createdRequest = await request.save();
    res.status(201).json(createdRequest);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      name, method, url, auth, headers, queryParams, 
      bodyType, body, formData, urlencoded, collectionId, folderId 
    } = req.body;
    
    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Request ID format' });
    }

    if (collectionId && !validateObjectId(collectionId)) {
      return res.status(400).json({ message: 'Invalid Collection ID format' });
    }

    if (folderId && !validateObjectId(folderId)) {
      return res.status(400).json({ message: 'Invalid Folder ID format' });
    }

    const request = await Request.findById(id);

    if (request) {
      if (request.createdBy.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized to update this request' });
      }

      request.name = name !== undefined ? name : request.name;
      request.method = method !== undefined ? method : request.method;
      request.url = url !== undefined ? url : request.url;
      request.auth = auth !== undefined ? auth : request.auth;
      request.headers = headers !== undefined ? headers : request.headers;
      request.queryParams = queryParams !== undefined ? queryParams : request.queryParams;
      request.bodyType = bodyType !== undefined ? bodyType : request.bodyType;
      request.body = body !== undefined ? body : request.body;
      request.formData = formData !== undefined ? formData : request.formData;
      request.urlencoded = urlencoded !== undefined ? urlencoded : request.urlencoded;
      request.collectionId = collectionId !== undefined ? collectionId : request.collectionId;
      request.folderId = folderId !== undefined ? folderId : request.folderId;

      const updatedRequest = await request.save();
      res.json(updatedRequest);
    } else {
      res.status(404).json({ message: 'Request not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Request ID format' });
    }

    const request = await Request.findById(id);

    if (request) {
      if (request.createdBy.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized to delete this request' });
      }

      await request.deleteOne();
      res.json({ message: 'Request removed' });
    } else {
      res.status(404).json({ message: 'Request not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const duplicateRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Request ID format' });
    }

    const originalRequest = await Request.findById(id);
    if (!originalRequest) {
      return res.status(404).json({ message: 'Original Request not found' });
    }

    if (originalRequest.createdBy.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to duplicate this request' });
    }

    const copyData = originalRequest.toObject();
    delete copyData._id;
    delete copyData.createdAt;
    delete copyData.updatedAt;
    copyData.name = `${originalRequest.name} (Copy)`;

    const newRequest = new Request(copyData);
    const savedRequest = await newRequest.save();
    res.status(201).json(savedRequest);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getRequests,
  createRequest,
  updateRequest,
  deleteRequest,
  duplicateRequest,
};
