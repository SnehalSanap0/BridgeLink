import { 
  collection, 
  doc, 
  updateDoc, 
  addDoc, 
  query, 
  where, 
  getDocs,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { notificationService } from './notificationService';
import type { ParsedCSVData, StudentRecord } from '../components/admin/CSVUpload';

interface CSVUploadRecord {
  id?: string;
  fileName: string;
  uploadedAt: Date;
  cloudinaryUrl: string;
  uploadedBy: string;
  college: string;
  branch: string;
  totalRecords: number;
  verifiedCount: number;
  students: StudentRecord[];
  isActive: boolean; // Whether this CSV is currently active for auto-verification
  lastUsed?: Date; // Last time this CSV was used for verification
}

interface VerificationResult {
  totalProcessed: number;
  verifiedCount: number;
  notFoundCount: number;
  alreadyVerifiedCount: number;
  verifiedUsers: Array<{
    userId: string;
    name: string;
    matchedRecord: StudentRecord;
  }>;
  notFoundUsers: Array<{
    userId: string;
    name: string;
    batchYear: number;
  }>;
}

class AutoVerificationService {
  /**
   * Store CSV upload metadata in Firebase and set as active
   */
  async storeCsvUpload(
    csvData: ParsedCSVData, 
    adminId: string, 
    college: string, 
    branch: string
  ): Promise<string> {
    try {
      // First, deactivate any existing active CSV for this college-branch
      await this.deactivateExistingCsv(college, branch);

      const uploadRecord: Omit<CSVUploadRecord, 'id'> = {
        fileName: csvData.fileName,
        uploadedAt: csvData.uploadedAt,
        cloudinaryUrl: csvData.cloudinaryUrl,
        uploadedBy: adminId,
        college,
        branch,
        totalRecords: csvData.totalRecords,
        verifiedCount: 0,
        students: csvData.students,
        isActive: true, // Set as active for auto-verification
        lastUsed: new Date()
      };

      const docRef = await addDoc(collection(db, 'csvUploads'), {
        ...uploadRecord,
        uploadedAt: serverTimestamp(),
        lastUsed: serverTimestamp()
      });

      return docRef.id;
    } catch (error) {
      console.error('Error storing CSV upload:', error);
      throw new Error('Failed to store CSV upload record');
    }
  }

  /**
   * Deactivate existing active CSV for a college-branch combination
   */
  private async deactivateExistingCsv(college: string, branch: string): Promise<void> {
    try {
      const q = query(
        collection(db, 'csvUploads'),
        where('college', '==', college),
        where('branch', '==', branch),
        where('isActive', '==', true)
      );

      const snapshot = await getDocs(q);
      const batch = [];

      for (const docSnapshot of snapshot.docs) {
        batch.push(
          updateDoc(doc(db, 'csvUploads', docSnapshot.id), {
            isActive: false
          })
        );
      }

      await Promise.all(batch);
    } catch (error) {
      console.error('Error deactivating existing CSV:', error);
    }
  }

  /**
   * Get all CSV uploads for a specific admin's college and branch
   */
  async getCsvUploads(college: string, branch: string): Promise<CSVUploadRecord[]> {
    try {
      const q = query(
        collection(db, 'csvUploads'),
        where('college', '==', college),
        where('branch', '==', branch)
      );

      const snapshot = await getDocs(q);
      const uploads: CSVUploadRecord[] = [];

      snapshot.forEach(doc => {
        const data = doc.data();
        uploads.push({
          id: doc.id,
          ...data,
          uploadedAt: data.uploadedAt?.toDate() || new Date(),
          lastUsed: data.lastUsed?.toDate(),
          isActive: data.isActive || false
        } as CSVUploadRecord);
      });

      return uploads.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
    } catch (error) {
      console.error('Error fetching CSV uploads:', error);
      return [];
    }
  }

  /**
   * Get the active CSV for a specific college and branch
   */
  async getActiveCsv(college: string, branch: string): Promise<CSVUploadRecord | null> {
    try {
      const q = query(
        collection(db, 'csvUploads'),
        where('college', '==', college),
        where('branch', '==', branch),
        where('isActive', '==', true)
      );

      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return null;
      }

      const doc = snapshot.docs[0]; // Should only be one active CSV
      const data = doc.data();
      
      return {
        id: doc.id,
        ...data,
        uploadedAt: data.uploadedAt?.toDate() || new Date(),
        lastUsed: data.lastUsed?.toDate(),
        isActive: data.isActive || false
      } as CSVUploadRecord;
    } catch (error) {
      console.error('Error fetching active CSV:', error);
      return null;
    }
  }

  // Cache for active CSVs to avoid repeated database queries
  private csvCache = new Map<string, { csv: CSVUploadRecord | null; timestamp: number }>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Get active CSV with caching for better performance
   */
  private async getActiveCsvCached(college: string, branch: string): Promise<CSVUploadRecord | null> {
    const cacheKey = `${college}-${branch}`;
    const cached = this.csvCache.get(cacheKey);
    
    // Return cached result if still valid
    if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
      return cached.csv;
    }
    
    // Fetch fresh data
    const csv = await this.getActiveCsv(college, branch);
    this.csvCache.set(cacheKey, { csv, timestamp: Date.now() });
    
    return csv;
  }

  /**
   * Automatically verify a single user against the active CSV (optimized)
   */
  async autoVerifyNewUser(
    userId: string,
    userData: {
      firstName: string;
      lastName: string;
      email: string;
      role: string;
      college: string;
      branch: string;
      batchYear: number;
      createdAt: Date;
      isVerified: boolean;
    }
  ): Promise<boolean> {
    try {
      // Get active CSV with caching
      const activeCsv = await this.getActiveCsvCached(userData.college, userData.branch);
      
      if (!activeCsv) {
        return false;
      }

      const userName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
      
      // Fast matching with optimized algorithm
      const matchedRecord = this.findMatchingRecordFast(
        userName,
        userData.batchYear,
        userData.branch,
        activeCsv.students
      );

      if (matchedRecord) {
        // Parallel operations for speed
        const [, ] = await Promise.all([
          this.verifyUserFast(userId, userData, activeCsv.uploadedBy, matchedRecord),
          // Update CSV last used timestamp (non-blocking)
          activeCsv.id ? updateDoc(doc(db, 'csvUploads', activeCsv.id), {
            lastUsed: serverTimestamp()
          }).catch(err => console.warn('Failed to update CSV timestamp:', err)) : Promise.resolve()
        ]);
        
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Error in auto-verification:', error);
      return false;
    }
  }

  /**
   * Auto-verify users based on uploaded CSV data
   */
  async autoVerifyUsers(
    csvData: ParsedCSVData,
    adminId: string,
    college: string,
    branch: string
  ): Promise<VerificationResult> {
    const result: VerificationResult = {
      totalProcessed: 0,
      verifiedCount: 0,
      notFoundCount: 0,
      alreadyVerifiedCount: 0,
      verifiedUsers: [],
      notFoundUsers: []
    };

    try {
      // Get all unverified users from the admin's college and branch
      const usersQuery = query(
        collection(db, 'users'),
        where('college', '==', college),
        where('branch', '==', branch),
        where('isVerified', '==', false)
      );

      const usersSnapshot = await getDocs(usersQuery);
      const unverifiedUsers = usersSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          firstName: data.firstName || '',
          lastName: data.lastName || '',
          email: data.email || '',
          role: data.role || '',
          college: data.college || '',
          branch: data.branch || '',
          batchYear: data.batchYear || new Date().getFullYear(),
          createdAt: data.createdAt || new Date(),
          isVerified: data.isVerified || false
        };
      });

      result.totalProcessed = unverifiedUsers.length;

      // Process each unverified user
      for (const user of unverifiedUsers) {
        const userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
        const userBatchYear = user.batchYear;

        // Find matching record in CSV data
        const matchedRecord = this.findMatchingRecordFast(
          userName, 
          userBatchYear, 
          user.branch, 
          csvData.students
        );

        if (matchedRecord) {
          // User found in CSV - verify them
          await this.verifyUserFast(user.id, user, adminId, matchedRecord);
          
          result.verifiedCount++;
          result.verifiedUsers.push({
            userId: user.id,
            name: userName,
            matchedRecord
          });
        } else {
          // User not found in CSV
          result.notFoundCount++;
          result.notFoundUsers.push({
            userId: user.id,
            name: userName,
            batchYear: userBatchYear
          });
        }
      }

      return result;

    } catch (error) {
      console.error('Error in auto-verification process:', error);
      throw new Error('Auto-verification process failed');
    }
  }

  /**
   * Fast matching algorithm with pre-computed normalization
   */
  private findMatchingRecordFast(
    userName: string, 
    userBatchYear: number, 
    userBranch: string, 
    csvStudents: StudentRecord[]
  ): StudentRecord | null {
    // Normalize once
    const normalizeString = (str: string) => 
      str.toLowerCase().trim().replace(/\s+/g, ' ');

    const normalizedUserName = normalizeString(userName);
    const normalizedUserBranch = normalizeString(userBranch);
    const nameWords = normalizedUserName.split(' ');
    
    // Early exit for invalid data
    if (!normalizedUserName || csvStudents.length === 0) return null;
    
    // Use for loop for better performance than array methods
    for (let i = 0; i < csvStudents.length; i++) {
      const student = csvStudents[i];
      
      // Quick batch year check first (fastest filter)
      if (student.batchYear !== userBatchYear) continue;
      
      const normalizedStudentName = normalizeString(student.name);
      const normalizedStudentBranch = normalizeString(student.branch);
      
      // Quick branch check
      if (normalizedStudentBranch !== normalizedUserBranch) continue;
      
      // Exact name match (fastest)
      if (normalizedStudentName === normalizedUserName) {
        return student;
      }
      
      // Partial name match only if we have enough words
      if (nameWords.length >= 2) {
        const studentWords = normalizedStudentName.split(' ');
        if (studentWords.length >= 2) {
          // Quick first/last name check
          const firstMatch = nameWords[0] === studentWords[0] || nameWords[0] === studentWords[studentWords.length - 1];
          const lastMatch = nameWords[nameWords.length - 1] === studentWords[studentWords.length - 1] || nameWords[nameWords.length - 1] === studentWords[0];
          
          if (firstMatch && lastMatch) {
            return student;
          }
        }
      }
    }
    
    return null;
  }

  /**
   * Fast user verification with parallel operations
   */
  private async verifyUserFast(
    userId: string, 
    userData: {
      firstName: string;
      lastName: string;
      email: string;
      role: string;
      college: string;
      branch: string;
      batchYear: number;
      createdAt: Date;
      isVerified: boolean;
    }, 
    adminId: string, 
    matchedRecord: StudentRecord
  ): Promise<void> {
    try {
      const userName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
      const updateData = {
        isVerified: true,
        verifiedAt: serverTimestamp(),
        verifiedBy: adminId,
        verificationMethod: 'auto_csv',
        csvMatchedRecord: {
          name: matchedRecord.name,
          rollNumber: matchedRecord.rollNumber,
          email: matchedRecord.email
        }
      };

      // Prepare all update operations
      const updates: Promise<void>[] = [];
      
      // Main users collection update
      updates.push(
        updateDoc(doc(db, 'users', userId), updateData)
      );

      // Hierarchical structure update (non-blocking)
      if (userData.role === 'student') {
        updates.push(
          updateDoc(
            doc(
              db, 
              'colleges', userData.college, 
              'branches', userData.branch, 
              'students', userData.batchYear.toString(), 
              'users', userId
            ),
            {
              isVerified: true,
              verifiedAt: serverTimestamp(),
              verifiedBy: adminId,
              verificationMethod: 'auto_csv'
            }
          ).catch(err => console.warn('Hierarchical update failed:', err))
        );
      } else if (userData.role === 'alumni') {
        updates.push(
          updateDoc(
            doc(
              db, 
              'colleges', userData.college, 
              'branches', userData.branch, 
              'alumni', userData.batchYear.toString(), 
              'users', userId
            ),
            {
              isVerified: true,
              verifiedAt: serverTimestamp(),
              verifiedBy: adminId,
              verificationMethod: 'auto_csv'
            }
          ).catch(err => console.warn('Hierarchical update failed:', err))
        );
      }

      // Notification (non-blocking)
      updates.push(
        notificationService.createUserVerificationNotification(
          userId,
          userName,
          true
        ).catch(err => console.warn('Notification failed:', err))
      );

      // Execute all updates in parallel
      await Promise.allSettled(updates);

    } catch (error) {
      console.error(`Error verifying user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Update CSV upload record with verification results
   */
  async updateCsvUploadResults(
    csvUploadId: string, 
    verificationResult: VerificationResult
  ): Promise<void> {
    try {
      const uploadRef = doc(db, 'csvUploads', csvUploadId);
      await updateDoc(uploadRef, {
        verifiedCount: verificationResult.verifiedCount,
        processedAt: serverTimestamp(),
        verificationResults: {
          totalProcessed: verificationResult.totalProcessed,
          verifiedCount: verificationResult.verifiedCount,
          notFoundCount: verificationResult.notFoundCount,
          alreadyVerifiedCount: verificationResult.alreadyVerifiedCount
        }
      });
    } catch (error) {
      console.error('Error updating CSV upload results:', error);
    }
  }
}

export const autoVerificationService = new AutoVerificationService();
export type { VerificationResult, CSVUploadRecord };
