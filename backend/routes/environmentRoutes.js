const express = require('express');
const router = express.Router();
const {
  getEnvironments,
  createEnvironment,
  updateEnvironment,
  deleteEnvironment,
} = require('../controllers/environmentController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createEnvironment);

router.route('/workspace/:workspaceId')
  .get(protect, getEnvironments);

router.route('/:id')
  .put(protect, updateEnvironment)
  .delete(protect, deleteEnvironment);

module.exports = router;
