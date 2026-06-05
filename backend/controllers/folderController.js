// Folder Controller

const Folder = require('../models/Folder');
const Request = require('../models/Request');
const { validateObjectId } = require('../utils/validation');

const getWorkspaceFolders = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    const folders = await Folder.find({
      workspaceId: workspaceId,
      createdBy: req.user._id,
    }).sort({ createdAt: 1 });

    res.json(folders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createFolder = async (req, res) => {
  try {
    const { name, collectionId, workspaceId, parentFolderId } = req.body;
    if (!name || !collectionId || !workspaceId) {
      return res.status(400).json({ message: 'Name, collectionId, and workspaceId are required' });
    }

    if (!validateObjectId(collectionId)) {
      return res.status(400).json({ message: 'Invalid Collection ID format' });
    }

    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    if (parentFolderId && !validateObjectId(parentFolderId)) {
      return res.status(400).json({ message: 'Invalid Parent Folder ID format' });
    }

    const folder = new Folder({
      name,
      collectionId,
      workspaceId,
      parentFolderId: parentFolderId || null,
      createdBy: req.user._id,
    });

    const createdFolder = await folder.save();
    res.status(201).json(createdFolder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateFolder = async (req, res) => {
  try {
    const { name } = req.body;
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Folder ID format' });
    }

    if (!name || name.trim() === '') {
      return res.status(400).json({ message: 'Name is required' });
    }

    const folder = await Folder.findById(id);

    if (folder) {
      if (folder.createdBy.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized to update this folder' });
      }

      folder.name = name;
      const updatedFolder = await folder.save();
      res.json(updatedFolder);
    } else {
      res.status(404).json({ message: 'Folder not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteFolderRecursive = async (folderId, userId) => {
  const subfolders = await Folder.find({ parentFolderId: folderId });
  for (const sub of subfolders) {
    await deleteFolderRecursive(sub._id, userId);
  }
  await Request.deleteMany({ folderId: folderId, createdBy: userId });
  await Folder.deleteOne({ _id: folderId, createdBy: userId });
};

const deleteFolder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Folder ID format' });
    }

    const folder = await Folder.findById(id);

    if (folder) {
      if (folder.createdBy.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized to delete this folder' });
      }

      await deleteFolderRecursive(id, req.user._id);
      res.json({ message: 'Folder and nested resources removed successfully' });
    } else {
      res.status(404).json({ message: 'Folder not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getWorkspaceFolders,
  createFolder,
  updateFolder,
  deleteFolder,
};
