const express = require('express');
const router = express.Router();
const {
  getCollections,
  createCollection,
  updateCollection,
  deleteCollection,
  importCollection
} = require('../controllers/collectionController');
const { protect } = require('../middleware/authMiddleware');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

router.route('/')
  .post(protect, createCollection);

router.post('/import', protect, upload.single('file'), importCollection);

router.route('/workspace/:workspaceId')
  .get(protect, getCollections);

router.route('/:id')
  .put(protect, updateCollection)
  .delete(protect, deleteCollection);

module.exports = router;
