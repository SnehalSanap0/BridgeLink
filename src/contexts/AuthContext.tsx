import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged,
  sendEmailVerification as firebaseSendEmailVerification
} from 'firebase/auth';
import { doc, setDoc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { notificationService } from '../services/notificationService';
import { autoVerificationService } from '../services/autoVerificationService';

/* eslint-disable */
// @ts-nocheck

// Define types directly in this file
interface AppUser {
  uid: string;
  email: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  role: 'admin' | 'alumni' | 'student';
  college: string;
  branch: string;
  batchYear: number;
  createdAt: Date;
  updatedAt: Date;
  emailVerified: boolean;
  isVerified: boolean;
}

interface SignUpData {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  password: string;
  role: 'alumni' | 'student';
  college: string;
  branch: string;
  batchYear: number;
}

interface AdminSignUpData {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  password: string;
  college: string;
  branch: string;
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (userData: SignUpData) => Promise<void>;
  signUpAdmin: (userData: AdminSignUpData) => Promise<void>;
  signOut: () => Promise<void>;
  sendEmailVerification: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!(auth as any)) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth as any, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          if (db as any) {
            const userDoc = await getDoc(doc(db as any, 'users', firebaseUser.uid));
            if (userDoc.exists()) {
              const userData = userDoc.data();
              
              // Handle both Firestore Timestamps and JavaScript Date objects
              const getDateValue = (dateField: any) => {
                if (!dateField) return new Date();
                if (dateField.toDate && typeof dateField.toDate === 'function') {
                  return dateField.toDate();
                }
                if (dateField instanceof Date) {
                  return dateField;
                }
                return new Date(dateField);
              };
              
              setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email!,
                firstName: userData.firstName,
                middleName: userData.middleName,
                lastName: userData.lastName,
                role: userData.role,
                college: userData.college || '',
                branch: userData.branch,
                batchYear: userData.batchYear,
                createdAt: getDateValue(userData.createdAt),
                updatedAt: getDateValue(userData.updatedAt),
                emailVerified: true, // Always set to true since we removed verification requirement
                isVerified: userData.isVerified || false // Default to false if not set
              });
            } else {
              // User document doesn't exist yet, set user to null
              setUser(null);
            }
          } else {
            // Database not available, set user to null
            setUser(null);
          }
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!(auth as any)) {
      throw new Error('Firebase not initialized');
    }
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth as any, email, password);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  // Helper function to get admin IDs for a college
  const getAdminIds = async (college: string): Promise<string[]> => {
    try {
      const adminsQuery = query(
        collection(db as any, 'users'),
        where('role', '==', 'admin'),
        where('college', '==', college)
      );
      const adminSnapshot = await getDocs(adminsQuery);
      return adminSnapshot.docs.map(doc => doc.id);
    } catch (error) {
      console.error('Error getting admin IDs:', error);
      return [];
    }
  };

  // Helper function to notify admins of new user
  const notifyAdminsOfNewUser = async (
    userId: string,
    userName: string,
    userEmail: string,
    userRole: string,
    userCollege: string,
    userBranch: string
  ) => {
    const adminIds = await getAdminIds(userCollege);
    if (adminIds.length > 0) {
      await notificationService.notifyAdminsOfNewUser(
        userId,
        userName,
        userEmail,
        userRole,
        userCollege,
        userBranch,
        adminIds
      );
    }
  };

  const signUp = async (userData: SignUpData) => {
    if (!(auth as any) || !(db as any)) {
      throw new Error('Firebase not initialized');
    }
    setLoading(true);
    try {
      const { user: firebaseUser } = await createUserWithEmailAndPassword(
        auth as any, 
        userData.email, 
        userData.password
      );

      const userDoc = {
        firstName: userData.firstName,
        middleName: userData.middleName || '',
        lastName: userData.lastName,
        role: userData.role,
        college: userData.college,
        branch: userData.branch,
        batchYear: userData.batchYear,
        createdAt: new Date(),
        updatedAt: new Date(),
        emailVerified: true,
        isVerified: false // New users need admin verification
      };

      // Create user document in /users collection
      await setDoc(doc(db as any, 'users', firebaseUser.uid), userDoc);

      // Create user document in college -> branch -> role hierarchy
      // First create the branch document to ensure proper structure
      await setDoc(doc(db as any, 'colleges', userData.college, 'branches', userData.branch), {
        name: userData.branch,
        college: userData.college,
        createdAt: new Date()
      }, { merge: true });

      if (userData.role === 'student') {
        // Create batch year document first
        await setDoc(doc(db as any, 'colleges', userData.college, 'branches', userData.branch, 'students', userData.batchYear.toString()), {
          batchYear: userData.batchYear,
          createdAt: new Date()
        }, { merge: true });
        
        // For students: colleges/{college}/branches/{branch}/students/{batchYear}/users/{userId}
        await setDoc(doc(db as any, 'colleges', userData.college, 'branches', userData.branch, 'students', userData.batchYear.toString(), 'users', firebaseUser.uid), {
          ...userDoc,
          uid: firebaseUser.uid,
          email: userData.email
        });
      } else if (userData.role === 'alumni') {
        // Create batch year document first
        await setDoc(doc(db as any, 'colleges', userData.college, 'branches', userData.branch, 'alumni', userData.batchYear.toString()), {
          batchYear: userData.batchYear,
          createdAt: new Date()
        }, { merge: true });
        
        // For alumni: colleges/{college}/branches/{branch}/alumni/{batchYear}/users/{userId}
        await setDoc(doc(db as any, 'colleges', userData.college, 'branches', userData.branch, 'alumni', userData.batchYear.toString(), 'users', firebaseUser.uid), {
          ...userDoc,
          uid: firebaseUser.uid,
          email: userData.email
        });
      } else {
        // For admins: colleges/{college}/branches/{branch}/admins/{userId}
        await setDoc(doc(db as any, 'colleges', userData.college, 'branches', userData.branch, 'admins', firebaseUser.uid), {
          ...userDoc,
          uid: firebaseUser.uid,
          email: userData.email
        });
      }
      
      // Send email verification
      await firebaseSendEmailVerification(firebaseUser);
      
      // Try auto-verification against active CSV
      try {
        await autoVerificationService.autoVerifyNewUser(
          firebaseUser.uid,
          {
            firstName: userData.firstName,
            lastName: userData.lastName,
            email: userData.email,
            role: userData.role,
            college: userData.college,
            branch: userData.branch,
            batchYear: userData.batchYear,
            createdAt: new Date(),
            isVerified: false
          }
        );
        
        // Auto-verification completed silently
      } catch (autoVerifyError) {
        console.error('Error in auto-verification:', autoVerifyError);
        // Continue with normal flow even if auto-verification fails
      }
      
      // Notify admins of new user registration (only if not auto-verified)
      try {
        await notifyAdminsOfNewUser(
          firebaseUser.uid,
          `${userData.firstName} ${userData.lastName}`,
          userData.email,
          userData.role,
          userData.college,
          userData.branch
        );
      } catch (notificationError) {
        console.error('Error creating admin notification:', notificationError);
        // Don't throw here as the main signup was successful
      }
      
      // Don't set loading to false here - let the auth state change handle it
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const signUpAdmin = async (userData: AdminSignUpData) => {
    if (!(auth as any) || !(db as any)) {
      throw new Error('Firebase not initialized');
    }
    setLoading(true);
    try {
      // Check if admin already exists for this college-branch combination
      const adminCollectionRef = collection(db as any, 'colleges', userData.college, 'branches', userData.branch, 'admins');
      const adminSnapshot = await getDocs(adminCollectionRef);
      
      if (!adminSnapshot.empty) {
        setLoading(false);
        throw new Error(`Admin already exists for ${userData.college} - ${userData.branch}. Only one admin is allowed per branch.`);
      }

      // Create the user account
      const { user: firebaseUser } = await createUserWithEmailAndPassword(
        auth as any, 
        userData.email, 
        userData.password
      );

      const userDoc = {
        firstName: userData.firstName,
        middleName: userData.middleName || '',
        lastName: userData.lastName,
        role: 'admin' as const,
        college: userData.college,
        branch: userData.branch,
        batchYear: new Date().getFullYear(), // Current year for admins
        createdAt: new Date(),
        updatedAt: new Date(),
        emailVerified: true
      };

      // Create user document in /users collection
      await setDoc(doc(db as any, 'users', firebaseUser.uid), userDoc);

      // Create user document in college -> branch -> admin hierarchy
      await setDoc(doc(db as any, 'colleges', userData.college, 'branches', userData.branch, 'admins', firebaseUser.uid), {
        ...userDoc,
        uid: firebaseUser.uid,
        email: userData.email
      });

      // Send email verification
      await firebaseSendEmailVerification(firebaseUser);
      
      // Don't set loading to false here - let the auth state change handle it
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const signOut = async () => {
    if (!(auth as any)) {
      throw new Error('Firebase not initialized');
    }
    setLoading(true);
    try {
      await firebaseSignOut(auth as any);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const sendEmailVerification = async () => {
    if (!(auth as any) || !(auth as any).currentUser) {
      throw new Error('Firebase not initialized or no user');
    }
    await firebaseSendEmailVerification((auth as any).currentUser);
  };

  const value: AuthContextType = {
    user,
    loading,
    signIn,
    signUp,
    signUpAdmin,
    signOut,
    sendEmailVerification
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};