import { create } from "zustand";
import { auth, db } from "@/firebase/config";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { notificationService } from "../services/notificationService";
import { autoVerificationService } from "../services/autoVerificationService";

export interface AppUser {
  uid: string;
  email: string;
  college: string;
  role: "student" | "alumni" | "admin";
  firstName: string;
  middleName?: string;
  lastName: string;
  branch: string;
  batchYear: number;
  emailVerified: boolean;
  isVerified: boolean;
}

interface AuthState {
  user: AppUser | null;
  loading: boolean;
  signUp: (data: {
    email: string;
    password: string;
    college: string;
    role: "student" | "alumni" | "admin";
    firstName: string;
    middleName?: string;
    lastName: string;
    branch: string;
    batchYear: number;
  }) => Promise<void>;
  signUpAdmin: (data: {
    email: string;
    password: string;
    college: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    branch: string;
  }) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  sendVerification: () => Promise<void>;
}

// Helper function to get admin IDs for a college
const getAdminIds = async (college: string): Promise<string[]> => {
  try {
    const adminsQuery = query(
      collection(db, 'users'),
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
  try {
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
  } catch (error) {
    console.error('Error notifying admins of new user:', error);
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,

  signUp: async ({
    email,
    password,
    college,
    role,
    firstName,
    middleName,
    lastName,
    branch,
    batchYear,
  }) => {

    const { user } = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const userDoc = {
      firstName,
      middleName: middleName || "",
      lastName,
      role,
      college,
      branch,
      batchYear,
      createdAt: new Date(),
      updatedAt: new Date(),
      emailVerified: true,
      isVerified: false, // New users need admin verification
    };

    const newUser: AppUser = {
      uid: user.uid,
      email,
      ...userDoc,
      emailVerified: user.emailVerified,
      isVerified: false, // New users need admin verification
    };

    // Create user document in /users collection
    await setDoc(doc(db, "users", user.uid), {
      ...userDoc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Create college hierarchy
    // First create the branch document
    await setDoc(
      doc(db, "colleges", college, "branches", branch),
      {
        name: branch,
        college: college,
        createdAt: new Date(),
      },
      { merge: true }
    );

    if (role === "student") {
      // Create batch year document first
      await setDoc(
        doc(
          db,
          "colleges",
          college,
          "branches",
          branch,
          "students",
          batchYear.toString()
        ),
        {
          batchYear: batchYear,
          createdAt: new Date(),
        },
        { merge: true }
      );

      // For students: colleges/{college}/branches/{branch}/students/{batchYear}/users/{userId}
      await setDoc(
        doc(
          db,
          "colleges",
          college,
          "branches",
          branch,
          "students",
          batchYear.toString(),
          "users",
          user.uid
        ),
        {
          ...userDoc,
          uid: user.uid,
          email: email,
        }
      );
    } else if (role === "alumni") {
      // Create batch year document first
      await setDoc(
        doc(
          db,
          "colleges",
          college,
          "branches",
          branch,
          "alumni",
          batchYear.toString()
        ),
        {
          batchYear: batchYear,
          createdAt: new Date(),
        },
        { merge: true }
      );

      // For alumni: colleges/{college}/branches/{branch}/alumni/{batchYear}/users/{userId}
      await setDoc(
        doc(
          db,
          "colleges",
          college,
          "branches",
          branch,
          "alumni",
          batchYear.toString(),
          "users",
          user.uid
        ),
        {
          ...userDoc,
          uid: user.uid,
          email: email,
        }
      );
    }

    set({ user: newUser });
    
    // Run email verification and auto-verification in parallel for speed
    await Promise.allSettled([
      sendEmailVerification(user),
      // Auto-verification runs in parallel
      autoVerificationService.autoVerifyNewUser(
        user.uid,
        {
          firstName,
          lastName,
          email,
          role,
          college,
          branch,
          batchYear,
          createdAt: new Date(),
          isVerified: false
        }
      ).then(wasAutoVerified => {
        if (wasAutoVerified) {
          // Update the user state to reflect verification
          const updatedUser = { ...newUser, isVerified: true };
          set({ user: updatedUser });
          return true;
        } else {
          return false;
        }
      }).catch(autoVerifyError => {
        console.error('Error in auto-verification:', autoVerifyError);
        return false;
      })
    ]);
    
    // Notify admins of new user registration (only if not auto-verified)
    try {
      await notifyAdminsOfNewUser(
        user.uid,
        `${firstName} ${lastName}`,
        email,
        role,
        college,
        branch
      );
    } catch (notificationError) {
      console.error('Error creating admin notification:', notificationError);
      // Don't throw here as the main signup was successful
    }
  },

  signUpAdmin: async ({
    email,
    password,
    college,
    firstName,
    middleName,
    lastName,
    branch,
  }) => {

    // Check if admin already exists for this college-branch combination
    const adminCollectionRef = collection(
      db,
      "colleges",
      college,
      "branches",
      branch,
      "admins"
    );
    const adminSnapshot = await getDocs(adminCollectionRef);

    if (!adminSnapshot.empty) {
      throw new Error(
        `Admin already exists for ${college} - ${branch}. Only one admin is allowed per branch.`
      );
    }

    const { user } = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const userDoc = {
      firstName,
      middleName: middleName || "",
      lastName,
      role: "admin" as const,
      college,
      branch,
      batchYear: new Date().getFullYear(), // Current year for admins
      createdAt: new Date(),
      updatedAt: new Date(),
      emailVerified: true,
      isVerified: true, // Admins are auto-verified since they manage verification
    };

    const newUser: AppUser = {
      uid: user.uid,
      email,
      ...userDoc,
      emailVerified: user.emailVerified,
      isVerified: true, // Admins are auto-verified since they manage verification
    };

    // Create user document in /users collection
    await setDoc(doc(db, "users", user.uid), {
      ...userDoc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Create user document in college -> branch -> admin hierarchy
    await setDoc(
      doc(db, "colleges", college, "branches", branch, "admins", user.uid),
      {
        ...userDoc,
        uid: user.uid,
        email: email,
      }
    );

    set({ user: newUser });
    await sendEmailVerification(user);
  },

  login: async (email, password) => {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists()) {
      const userData = snap.data();
      const appUser: AppUser = {
        ...userData,
        uid: user.uid,
        email: user.email || userData.email,
        emailVerified: user.emailVerified,
        isVerified: userData.isVerified || false,
      } as AppUser;
      
      // Check if user is verified (except for admins who auto-verify)
      if (!appUser.isVerified && appUser.role !== 'admin') {
        throw new Error('Your account is pending verification by an admin. Please wait for approval.');
      }
      
      set({ user: appUser });
    }
  },

  logout: async () => {
    await signOut(auth);
    set({ user: null });
  },

  sendVerification: async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  },
}));

// Sync auth state
onAuthStateChanged(auth, async (firebaseUser) => {
  if (firebaseUser) {
    const snap = await getDoc(doc(db, "users", firebaseUser.uid));
    if (snap.exists()) {
      const userData = snap.data();
      const appUser: AppUser = {
        ...userData,
        uid: firebaseUser.uid,
        email: firebaseUser.email || userData.email,
        emailVerified: firebaseUser.emailVerified,
        isVerified: userData.isVerified || false, // Default to false if not set
      } as AppUser;
      
      // Only set user if they are verified or are an admin
      if (appUser.isVerified || appUser.role === 'admin') {
        useAuthStore.setState({
          user: appUser,
          loading: false,
        });
      } else {
        // User exists but is not verified - set to null to prevent access
        useAuthStore.setState({ user: null, loading: false });
      }
    } else {
      useAuthStore.setState({ user: null, loading: false });
    }
  } else {
    useAuthStore.setState({ user: null, loading: false });
  }
});
