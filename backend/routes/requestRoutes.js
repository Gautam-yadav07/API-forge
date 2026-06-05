const express = require('express');
const router = express.Router();
const {
  getRequests,
  createRequest,
  updateRequest,
  deleteRequest,
  duplicateRequest,
} = require('../controllers/requestController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createRequest);

router.route('/collection/:collectionId')
  .get(protect, getRequests);

router.route('/:id/duplicate')
  .post(protect, duplicateRequest);

router.route('/:id')
  .put(protect, updateRequest)
  .delete(protect, deleteRequest);

module.exports = router;
