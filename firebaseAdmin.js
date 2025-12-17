const admin = require('firebase-admin');
require('dotenv').config(); // Load env vars for scripts

const fs = require('fs');
const path = require('path');

// Initialize with robust strategy
if (!admin.apps.length) {
    try {
        const credentialsPath = path.join(__dirname, 'credentials.json');

        // 1. Try loading credentials.json (Local Development)
        // Check if file exists to avoid crashes
        if (fs.existsSync(credentialsPath)) {
            const serviceAccount = require(credentialsPath);
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log("Firebase Admin Initialized with Credentials File");
        } else {
            throw new Error("credentials.json not found");
        }
    } catch (e) {
        // 2. Fallback: Use Environment Variables (Vercel / Production)
        console.log("Credentials file not found or failed, checking Environment Variables...");

        if (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
            try {
                // Handle private key newlines for Vercel
                const privateKey = process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');

                admin.initializeApp({
                    credential: admin.credential.cert({
                        projectId: process.env.FIREBASE_PROJECT_ID,
                        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                        privateKey: privateKey
                    })
                });
                console.log("Firebase Admin Initialized with Environment Variables");
            } catch (err) {
                console.error("Firebase Admin Env Var Init Failed", err);
            }
        } else {
            // 3. Fallback: Default Strategy (likely to fail on Vercel but good for GCP)
            console.log("Environment variables missing, using Default Strategy");
            try {
                admin.initializeApp();
            } catch (err) {
                console.error("Firebase Admin Default Init Failed", err);
            }
        }
    }
}

let db, auth;
try {
    if (admin.apps.length) {
        db = admin.firestore();
        auth = admin.auth();
        console.log("✅ Firebase Services Initialized: DB & Auth ready");
    } else {
        console.error("❌ Firebase App not initialized, skipping services.");
    }
} catch (error) {
    console.error("❌ Error accessing Firebase services:", error);
}

module.exports = { admin, db, auth };