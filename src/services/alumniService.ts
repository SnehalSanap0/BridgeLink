import { db } from '../firebase/config';
import { collection, getDocs } from 'firebase/firestore';
import type { Student } from '../types/student';

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Service for fetching alumni data from Firebase Firestore
 * Database structure: colleges/{college}/branches/{branch}/alumni/{batchYear}/users/{userId}
 */

export class AlumniService {
  /**
   * Fetch all alumni from a specific college and branch
   */
  static async getAlumniByCollegeAndBranch(college: string, branch: string): Promise<Student[]> {
    try {
      const alumni: Student[] = [];
      
      // Get all batch years for alumni in this college/branch
      const alumniRef = collection(db, 'colleges', college, 'branches', branch, 'alumni');
      const batchSnapshot = await getDocs(alumniRef);
      
      // For each batch year, get all alumni users
      for (const batchDoc of batchSnapshot.docs) {
        const batchYear = parseInt(batchDoc.id);
        
        const usersRef = collection(db, 'colleges', college, 'branches', branch, 'alumni', batchDoc.id, 'users');
        const usersSnapshot = await getDocs(usersRef);
        
        usersSnapshot.forEach((userDoc) => {
          const userData = userDoc.data() as any;
          
          alumni.push({
            id: userDoc.id,
            firstName: userData.firstName || '',
            lastName: userData.lastName || '',
            email: userData.email || '',
            college: userData.college || college,
            branch: userData.branch || branch,
            batchYear: userData.batchYear || batchYear,
            rollNumber: userData.rollNumber,
            phoneNumber: userData.phoneNumber,
            profilePicture: userData.profilePicture,
            isActive: userData.isActive ?? true,
            joinedDate: userData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            lastActive: userData.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            emailVerified: userData.emailVerified ?? false
          });
        });
      }
      
      return alumni;
    } catch (error) {
      console.error('Error fetching alumni:', error);
      throw new Error('Failed to fetch alumni data');
    }
  }
}
