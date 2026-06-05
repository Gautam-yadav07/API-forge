const express = require('express');
const router = express.Router();
const { 
  executeRequest, 
  executeLoadTest,
  getWorkspaceCookies,
  deleteWorkspaceCookie,
  clearWorkspaceCookies
} = require('../controllers/proxyController');
const { protect } = require('../middleware/authMiddleware');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

router.post('/', protect, upload.any(), executeRequest);
router.post('/load-test', protect, upload.any(), executeLoadTest);

// Cookie management routes
router.route('/cookies/:workspaceId')
  .get(protect, getWorkspaceCookies)
  .delete(protect, clearWorkspaceCookies);

router.route('/cookies/:workspaceId/:name')
  .delete(protect, deleteWorkspaceCookie);

module.exports = router;
