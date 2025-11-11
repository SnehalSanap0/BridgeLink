/**
 * Utility to migrate users from hierarchical structure to flat structure
 * This is needed for AI matching to work properly
 * 
 * Run this once to populate the flat users collection from the hierarchical structure
 */

import { db } from '../firebase/config';
import { collection, getDocs, doc, setDoc } from 'firebase/firestore';

export const migrateUsersToFlatStructure = async () => {
  console.log('Starting user migration to flat structure...');
  
  try {
    // Get all colleges
    const collegesSnapshot = await getDocs(collection(db, 'colleges'));
    let totalMigrated = 0;
    
    for (const collegeDoc of collegesSnapshot.docs) {
      const collegeName = collegeDoc.id;
      console.log(`Processing college: ${collegeName}`);
      
      // Get all branches in this college
      const branchesSnapshot = await getDocs(collection(db, 'colleges', collegeName, 'branches'));
      
      for (const branchDoc of branchesSnapshot.docs) {
        const branchName = branchDoc.id;
        console.log(`  Processing branch: ${branchName}`);
        
        // Process students
        const studentBatchesSnapshot = await getDocs(collection(db, 'colleges', collegeName, 'branches', branchName, 'students'));
        for (const batchDoc of studentBatchesSnapshot.docs) {
          const batchYear = batchDoc.id;
          const studentsSnapshot = await getDocs(collection(db, 'colleges', collegeName, 'branches', branchName, 'students', batchYear, 'users'));
          
          for (const studentDoc of studentsSnapshot.docs) {
            const userId = studentDoc.id;
            const userData = studentDoc.data();
            
            // Create/update in flat structure
            await setDoc(doc(db, 'users', userId), {
              ...userData,
              uid: userId,
              role: 'student',
              college: collegeName,
              branch: branchName,
              batchYear: parseInt(batchYear)
            });
            
            totalMigrated++;
            console.log(`    Migrated student: ${userData.firstName} ${userData.lastName}`);
          }
        }
        
        // Process alumni
        const alumniBatchesSnapshot = await getDocs(collection(db, 'colleges', collegeName, 'branches', branchName, 'alumni'));
        for (const batchDoc of alumniBatchesSnapshot.docs) {
          const batchYear = batchDoc.id;
          const alumniSnapshot = await getDocs(collection(db, 'colleges', collegeName, 'branches', branchName, 'alumni', batchYear, 'users'));
          
          for (const alumniDoc of alumniSnapshot.docs) {
            const userId = alumniDoc.id;
            const userData = alumniDoc.data();
            
            // Create/update in flat structure
            await setDoc(doc(db, 'users', userId), {
              ...userData,
              uid: userId,
              role: 'alumni',
              college: collegeName,
              branch: branchName,
              batchYear: parseInt(batchYear)
            });
            
            totalMigrated++;
            console.log(`    Migrated alumni: ${userData.firstName} ${userData.lastName}`);
          }
        }
        
        // Process admins
        const adminsSnapshot = await getDocs(collection(db, 'colleges', collegeName, 'branches', branchName, 'admins'));
        for (const adminDoc of adminsSnapshot.docs) {
          const userId = adminDoc.id;
          const userData = adminDoc.data();
          
          // Create/update in flat structure
          await setDoc(doc(db, 'users', userId), {
            ...userData,
            uid: userId,
            role: 'admin',
            college: collegeName,
            branch: branchName
          });
          
          totalMigrated++;
          console.log(`    Migrated admin: ${userData.firstName} ${userData.lastName}`);
        }
      }
    }
    
    console.log(`✅ Migration completed! Migrated ${totalMigrated} users to flat structure.`);
    return totalMigrated;
    
  } catch (error) {
    console.error('❌ Error during migration:', error);
    throw error;
  }
};

// Helper function to run migration from browser console
declare global {
  interface Window {
    migrateUsers: () => Promise<number>;
  }
}

window.migrateUsers = migrateUsersToFlatStructure;
