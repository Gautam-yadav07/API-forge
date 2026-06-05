const express = require('express');
const router = express.Router();
const {
  getWorkspaceFolders,
  createFolder,
  updateFolder,
  deleteFolder,
} = require('../controllers/folderController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createFolder);

router.route('/workspace/:workspaceId')
  .get(protect, getWorkspaceFolders);

router.route('/:id')
  .put(protect, updateFolder)
  .delete(protect, deleteFolder);

module.exports = router;
