const express = require('express');
const router = express.Router();
const {
  getHistory,
  createHistory,
  deleteHistory,
  clearHistory,
} = require('../controllers/historyController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createHistory);

router.route('/:id')
  .delete(protect, deleteHistory);

router.route('/workspace/:workspaceId')
  .get(protect, getHistory)
  .delete(protect, clearHistory);

module.exports = router;
