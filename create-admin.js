const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
// You'll need to download your service account key from Firebase Console
const serviceAccount = require('./path-to-your-service-account-key.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const auth = admin.auth();
const db = admin.firestore();

async function createAdminUser() {
  try {
    // Create user in Authentication
    const userRecord = await auth.createUser({
      email: 'admin@yourdomain.com',
      password: 'your-secure-password',
      emailVerified: true
    });

    console.log('Successfully created new user:', userRecord.uid);

    // Create user document in Firestore
    const userData = {
      firstName: 'Admin',
      lastName: 'User',
      middleName: '',
      role: 'admin',
      branch: 'Computer Science', // Change as needed
      batchYear: 2024,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      emailVerified: true
    };

    // Add to users collection
    await db.collection('users').doc(userRecord.uid).set(userData);

    // Add to branch-specific collection
    await db.collection('branches')
      .doc('Computer Science') // Change to your branch
      .collection('admins')
      .doc(userRecord.uid)
      .set({
        ...userData,
        uid: userRecord.uid,
        email: 'admin@yourdomain.com'
      });

    console.log('Admin user created successfully!');
    console.log('Email:', 'admin@yourdomain.com');
    console.log('UID:', userRecord.uid);
    
  } catch (error) {
    console.error('Error creating admin user:', error);
  }
}

createAdminUser();
