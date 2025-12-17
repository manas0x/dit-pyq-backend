const { auth, db } = require('../firebaseAdmin');

async function verifyAdmin(req, res, next) {
    try {
        const token = req.headers.authorization?.split('Bearer ')[1];

        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const decodedToken = await auth.verifyIdToken(token);
        const uid = decodedToken.uid;

        // Check if user is in 'admins' collection
        const adminDoc = await db.collection('admins').doc(uid).get();

        if (!adminDoc.exists || adminDoc.data().role !== 'admin') {
            return res.status(403).json({ error: 'Access Denied: Not an admin' });
        }

        req.user = decodedToken;
        next();
    } catch (error) {
        console.error("Auth Token Verification Failed:", error.code, error.message);
        return res.status(401).json({
            error: 'Invalid Token',
            details: error.message,
            code: error.code
        });
    }
}

module.exports = verifyAdmin;
