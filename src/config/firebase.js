const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

if (!admin.apps.length) {
  try {
    // Look for 'serviceAccountKey.json' in the same folder as this script
    const localKey = path.join(__dirname, 'serviceAccountKey.json');
    
    if (fs.existsSync(localKey)) {
      admin.initializeApp({
        credential: admin.credential.cert(require(localKey))
      });
      console.log('Firebase Admin initialized using serviceAccountKey.json');
    } else {
      console.error('CRITICAL: serviceAccountKey.json NOT found at:', localKey);
      // Fallback to default (likely to cause 500 error locally)
      admin.initializeApp({
        credential: admin.credential.applicationDefault()
      });
    }
  } catch (e) {
    console.error('Firebase init failed:', e.message);
  }
}

const db = admin.firestore();
const auth = admin.auth();

module.exports = { admin, db, auth };
