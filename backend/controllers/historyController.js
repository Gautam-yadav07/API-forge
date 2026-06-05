// History Controller

const History = require('../models/History');

const getHistory = async (req, res) => {
  try {
    const history = await History.find({
      workspaceId: req.params.workspaceId,
      createdBy: req.user._id,
    })
      .sort({ createdAt: -1 })
      .limit(50);
      
    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createHistory = async (req, res) => {
  try {
    const { 
      requestName, method, url, auth, headers, queryParams, 
      bodyType, body, formData, urlencoded, workspaceId 
    } = req.body;

    if (!workspaceId) {
      return res.status(400).json({ message: 'Workspace ID is required to save history' });
    }

    const newHistory = new History({
      requestName,
      method,
      url,
      auth,
      headers,
      queryParams,
      bodyType,
      body,
      formData,
      urlencoded,
      workspaceId,
      createdBy: req.user._id,
    });

    const savedHistory = await newHistory.save();
    res.status(201).json(savedHistory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteHistory = async (req, res) => {
  try {
    const historyItem = await History.findById(req.params.id);

    if (historyItem) {
      if (historyItem.createdBy.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: 'Not authorized' });
      }
      await historyItem.deleteOne();
      res.json({ message: 'History item removed' });
    } else {
      res.status(404).json({ message: 'History item not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const clearHistory = async (req, res) => {
  try {
    await History.deleteMany({
      workspaceId: req.params.workspaceId,
      createdBy: req.user._id,
    });
    res.json({ message: 'Workspace history cleared' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getHistory,
  createHistory,
  deleteHistory,
  clearHistory,
};
