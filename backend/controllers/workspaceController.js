// Workspace Controller

const Workspace = require('../models/Workspace');
const User = require('../models/User');
const { validateObjectId } = require('../utils/validation');

const getWorkspaces = async (req, res) => {
  try {
    const workspaces = await Workspace.find({
      $or: [
        { createdBy: req.user._id },
        { 'members.user': req.user._id }
      ]
    }).populate('members.user', 'name email').sort({ createdAt: -1 });
    
    res.json(workspaces);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createWorkspace = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({
      success: false, 
      message: 'Workspace name is required' 
    });

    const workspace = new Workspace({
      name,
      createdBy: req.user._id,
      members: [],
    });

    const createdWorkspace = await workspace.save();
    res.status(201).json(createdWorkspace);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateWorkspace = async (req, res) => {
  try {
    const { name } = req.body;
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    const workspace = await Workspace.findById(id);

    if (!workspace) return res.status(404).json({ message: 'Workspace not found' });

    const isOwner = workspace.createdBy.toString() === req.user._id.toString();
    const isEditor = workspace.members.some(
      m => m.user.toString() === req.user._id.toString() && m.role === 'editor'
    );

    if (!isOwner && !isEditor) {
      return res.status(401).json({ message: 'Not authorized to update this workspace' });
    }

    workspace.name = name || workspace.name;
    const updatedWorkspace = await workspace.save();
    res.json(updatedWorkspace);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteWorkspace = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    const workspace = await Workspace.findById(id);

    if (!workspace) return res.status(404).json({ message: 'Workspace not found' });

    if (workspace.createdBy.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Only the owner can delete this workspace' });
    }

    await workspace.deleteOne();
    res.json({ message: 'Workspace removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addMember = async (req, res) => {
  try {
    const { email, role } = req.body;
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    const workspace = await Workspace.findById(id);

    if (!workspace) return res.status(404).json({ message: 'Workspace not found' });

    if (workspace.createdBy.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Only the owner can add members' });
    }

    const newMember = await User.findOne({ email });
    if (!newMember) return res.status(404).json({ message: 'User with this email not found' });

    if (workspace.members.some(m => m.user.toString() === newMember._id.toString()) || 
        workspace.createdBy.toString() === newMember._id.toString()) {
      return res.status(400).json({ message: 'User is already a member or owner' });
    }

    workspace.members.push({
      user: newMember._id,
      role: role || 'viewer',
    });

    const updatedWorkspace = await workspace.save();
    res.json(updatedWorkspace);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getWorkspaces,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  addMember
};
