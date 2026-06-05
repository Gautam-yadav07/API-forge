// Environment Controller

const Environment = require('../models/Environment');
const { validateObjectId } = require('../utils/validation');

const getEnvironments = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    const environments = await Environment.find({
      workspaceId: workspaceId,
    }).sort({ createdAt: -1 });
    res.json(environments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createEnvironment = async (req, res) => {
  try {
    const { name, workspaceId, variables } = req.body;
    if (!name || !workspaceId) {
      return res.status(400).json({ message: 'Name and workspaceId are required' });
    }

    if (!validateObjectId(workspaceId)) {
      return res.status(400).json({ message: 'Invalid Workspace ID format' });
    }

    if (variables && !Array.isArray(variables)) {
      return res.status(400).json({ message: 'Variables must be an array' });
    }

    if (variables) {
      for (const v of variables) {
        if (!v.key || typeof v.key !== 'string') {
          return res.status(400).json({ message: 'Each variable must have a valid string key' });
        }
      }
    }

    const environment = new Environment({
      name,
      workspaceId,
      variables: variables || [],
      createdBy: req.user._id,
    });

    const createdEnvironment = await environment.save();
    res.status(201).json(createdEnvironment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateEnvironment = async (req, res) => {
  try {
    const { name, variables } = req.body;
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Environment ID format' });
    }

    if (variables && !Array.isArray(variables)) {
      return res.status(400).json({ message: 'Variables must be an array' });
    }

    if (variables) {
      for (const v of variables) {
        if (!v.key || typeof v.key !== 'string') {
          return res.status(400).json({ message: 'Each variable must have a valid string key' });
        }
      }
    }

    const environment = await Environment.findById(id);

    if (environment) {
      environment.name = name || environment.name;
      environment.variables = variables !== undefined ? variables : environment.variables;
      
      const updatedEnvironment = await environment.save();
      res.json(updatedEnvironment);
    } else {
      res.status(404).json({ message: 'Environment not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteEnvironment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!validateObjectId(id)) {
      return res.status(400).json({ message: 'Invalid Environment ID format' });
    }

    const environment = await Environment.findById(id);

    if (environment) {
      await environment.deleteOne();
      res.json({ message: 'Environment removed' });
    } else {
      res.status(404).json({ message: 'Environment not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getEnvironments,
  createEnvironment,
  updateEnvironment,
  deleteEnvironment,
};
