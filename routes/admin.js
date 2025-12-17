const express = require('express');
const router = express.Router();
const verifyAdmin = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadPaper, getAllPapers, deletePaper, getPaperById } = require('../controllers/paperController');

// POST /api/admin/upload-paper
router.post('/admin/upload-paper', verifyAdmin, upload.single('paperFile'), uploadPaper);

// GET /api/papers (Protected? Or public?) - Let's make it protected for admin route file, but maybe public is needed for users?
// Actually frontend calls /api/papers/:id for delete. 
// And fetchAdminPapers calls getDocs directly from Firestore in frontend code?!
// Wait, admin-dashboard.js line 46 uses `getDocs(q)` which calls Firestore directly, NOT the backend API.
// BUT delete calls the backend API (line 104).

router.delete('/papers/:id', verifyAdmin, deletePaper);
router.get('/papers', getAllPapers); // Useful if we switch to API-based fetching
router.get('/papers/:id', getPaperById);

module.exports = router;
