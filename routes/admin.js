const express = require('express');
const router = express.Router();
const verifyAdmin = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadPaper } = require('../controllers/paperController');

// POST /api/admin/upload-paper
router.post('/admin/upload-paper', verifyAdmin, upload.single('paperFile'), uploadPaper);

module.exports = router;
