const express = require('express');
const router = express.Router();
const { executeQuery } = require('../controllers/databaseController');
const { protect } = require('../middleware/authMiddleware');

router.post('/query', protect, executeQuery);

module.exports = router;
