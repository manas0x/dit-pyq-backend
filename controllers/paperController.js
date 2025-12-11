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

        // Basic Validation
        if (!examType || !program || !branch || !subjectName || !subjectCode || !semester || !sessionYear) {
            return res.status(400).json({ error: 'Missing required metadata fields' });
        }

        // Upload to Cloudinary using upload_stream
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: `ditu-pyq/${sessionYear}/${subjectCode}`,
                resource_type: 'auto',
                public_id: `${subjectCode}_${sessionYear}_${uuidv4()}`, // Unique ID
            },
            async (error, result) => {
                if (error) {
                    console.error('Cloudinary Upload Error:', error);
                    return res.status(500).json({ error: 'Failed to upload file to storage' });
                }

                try {
                    // Create Paper Document in Firestore
                    const paperId = uuidv4();
                    const newPaper = {
                        paperId,
                        examType,
                        program,
                        branch,
                        subjectName,
                        subjectCode,
                        semester,
                        sessionYear,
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

module.exports = { uploadPaper };
