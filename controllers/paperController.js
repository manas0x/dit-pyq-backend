const { db } = require('../firebaseAdmin');
const cloudinary = require('../config/cloudinary');
const { v4: uuidv4 } = require('uuid');

async function uploadPaper(req, res) {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const {
            examType,
            program,
            branch,
            subjectName,
            subjectCode,
            semester,
            sessionYear
        } = req.body;

        // Sanitize inputs
        const cleanSessionYear = sessionYear ? sessionYear.trim() : '';
        const cleanSubjectCode = subjectCode ? subjectCode.trim() : '';
        const cleanSubjectName = subjectName ? subjectName.trim() : '';

        // Basic Validation
        if (!examType || !program || !branch || !subjectName || !subjectCode || !semester || !sessionYear) {
            return res.status(400).json({ error: 'Missing required metadata fields' });
        }

        // Upload to Cloudinary using upload_stream
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: `ditu-pyq/${cleanSessionYear}/${cleanSubjectCode}`,
                resource_type: 'auto',
                public_id: `${cleanSubjectCode}_${cleanSessionYear}_${uuidv4()}`, // Unique ID
            },
            async (error, result) => {
                if (error) {
                    console.error('Cloudinary Upload Error:', error);
                    return res.status(500).json({
                        error: 'Failed to upload file to storage',
                        details: error.message || error
                    });
                }

                try {
                    // Create Paper Document in Firestore
                    const paperId = uuidv4();
                    const newPaper = {
                        paperId,
                        examType,
                        program,
                        branch,
                        subjectName: cleanSubjectName,
                        subjectCode: cleanSubjectCode,
                        semester,
                        sessionYear: cleanSessionYear,
                        fileURL: result.secure_url,
                        cloudinaryPublicId: result.public_id,
                        uploadedBy: req.user.uid, // From verifyAdmin middleware
                        createdAt: new Date().toISOString()
                    };

                    await db.collection('papers').doc(paperId).set(newPaper);

                    return res.status(201).json({
                        message: 'Paper uploaded successfully',
                        paperId: paperId,
                        fileURL: result.secure_url
                    });

                } catch (dbError) {
                    console.error('Firestore Save Error:', dbError);
                    return res.status(500).json({ error: 'Failed to save metadata' });
                }
            }
        );

        // Pipe the buffer to the stream
        const bufferStream = require('stream').Readable.from(req.file.buffer);
        bufferStream.pipe(uploadStream);

    } catch (error) {
        console.error('Upload Controller Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
}

// ... existing uploadPaper ...

async function getAllPapers(req, res) {
    try {
        const snapshot = await db.collection('papers').orderBy('createdAt', 'desc').get();
        const papers = [];
        snapshot.forEach(doc => {
            papers.push({ id: doc.id, ...doc.data() });
        });
        res.json(papers);
    } catch (error) {
        console.error("Get Papers Error:", error);
        res.status(500).json({ error: "Failed to fetch papers" });
    }
}

async function deletePaper(req, res) {
    try {
        const { id } = req.params;
        const paperDoc = await db.collection('papers').doc(id).get();

        if (!paperDoc.exists) {
            return res.status(404).json({ error: "Paper not found" });
        }

        const paperData = paperDoc.data();

        // Optional: Delete from Cloudinary if public_id is stored
        if (paperData.cloudinaryPublicId) {
            try {
                await cloudinary.uploader.destroy(paperData.cloudinaryPublicId);
            } catch (cloudError) {
                console.error("Cloudinary Delete Warning:", cloudError);
            }
        }

        await db.collection('papers').doc(id).delete();
        res.json({ message: "Paper deleted successfully" });
    } catch (error) {
        console.error("Delete Paper Error:", error);
        res.status(500).json({ error: "Failed to delete paper" });
    }
}

async function getPaperById(req, res) {
    try {
        const { id } = req.params;
        if (!db) {
            console.error("❌ DB is undefined in getPaperById");
            return res.status(500).json({ error: "Database Connection Failed" });
        }
        console.log("Fetching paper:", id);
        const doc = await db.collection('papers').doc(id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Paper not found' });
        }
        res.json({ id: doc.id, ...doc.data() });
    } catch (error) {
        console.error('Get Paper Error:', error);
        res.status(500).json({ error: 'Internal Server Error', details: error.message });
    }
}

module.exports = { uploadPaper, getAllPapers, deletePaper, getPaperById };
