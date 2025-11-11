/* eslint-disable @typescript-eslint/no-explicit-any */
import { collection, query, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase/config';

export interface AdminDashboardStats {
  totalStudents: number;
  totalAlumni: number;
  activeMentorships: number;
  totalPosts: number;
  totalEvents: number;
  recentSignups: number;
}

export interface BranchUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'student' | 'alumni';
  batchYear: number;
  createdAt: Date;
  lastActive?: Date;
  isVerified: boolean;
}

export interface BranchMentorship {
  id: string;
  studentId: string;
  studentName: string;
  alumniId: string;
  alumniName: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
  message: string;
}

export interface BranchEvent {
  id: string;
  title: string;
  organizerId: string;
  organizerName: string;
  date: Date;
  location: string;
  type: string;
  registeredUsers: string[];
  maxParticipants?: number;
  createdAt: Date;
}

export interface BranchPost {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  likesCount: number;
  commentsCount: number;
  createdAt: Date;
  visibility: 'college' | 'global';
}

/**
 * Get dashboard statistics for a specific branch admin
 */
export const getAdminDashboardStats = async (college: string, branch: string): Promise<AdminDashboardStats> => {
  try {
    // Get all batch years for students and alumni in this branch
    const [studentBatchesSnapshot, alumniBatchesSnapshot] = await Promise.all([
      getDocs(collection(db, 'colleges', college, 'branches', branch, 'students')),
      getDocs(collection(db, 'colleges', college, 'branches', branch, 'alumni'))
    ]);

    let totalStudents = 0;
    let totalAlumni = 0;
    const branchUserIds: string[] = [];

    // Get all students from all batch years
    for (const batchDoc of studentBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db, 'colleges', college, 'branches', branch, 'students', batchDoc.id, 'users')
      );
      totalStudents += usersSnapshot.size;
      branchUserIds.push(...usersSnapshot.docs.map(doc => doc.id));
    }

    // Get all alumni from all batch years
    for (const batchDoc of alumniBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db, 'colleges', college, 'branches', branch, 'alumni', batchDoc.id, 'users')
      );
      totalAlumni += usersSnapshot.size;
      branchUserIds.push(...usersSnapshot.docs.map(doc => doc.id));
    }

    if (branchUserIds.length === 0) {
      return {
        totalStudents,
        totalAlumni,
        activeMentorships: 0,
        totalPosts: 0,
        totalEvents: 0,
        recentSignups: 0
      };
    }

    // Get mentorships involving users from this branch
    const mentorshipsSnapshot = await getDocs(collection(db, 'mentorshipRequests'));
    let activeMentorships = 0;
    
    mentorshipsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if ((branchUserIds.includes(data.studentId) || branchUserIds.includes(data.alumniId)) && 
          data.status === 'accepted') {
        activeMentorships++;
      }
    });

    // Get posts from users in this branch
    const postsSnapshot = await getDocs(collection(db, 'posts'));
    let totalPosts = 0;
    
    postsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (branchUserIds.includes(data.authorId)) {
        totalPosts++;
      }
    });

    // Get events organized by users in this branch
    const eventsSnapshot = await getDocs(collection(db, 'events'));
    let totalEvents = 0;
    
    eventsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (branchUserIds.includes(data.organizerId)) {
        totalEvents++;
      }
    });

    // Calculate recent signups (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    let recentSignups = 0;
    
    // Count recent student signups
    for (const batchDoc of studentBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db as any, 'colleges', college, 'branches', branch, 'students', batchDoc.id, 'users')
      );
      usersSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const createdAt = data.createdAt?.toDate();
        if (createdAt && createdAt >= thirtyDaysAgo) {
          recentSignups++;
        }
      });
    }
    
    // Count recent alumni signups
    for (const batchDoc of alumniBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db as any, 'colleges', college, 'branches', branch, 'alumni', batchDoc.id, 'users')
      );
      usersSnapshot.docs.forEach(doc => {
        const data = doc.data();
        const createdAt = data.createdAt?.toDate();
        if (createdAt && createdAt >= thirtyDaysAgo) {
          recentSignups++;
        }
      });
    }

    return {
      totalStudents,
      totalAlumni,
      activeMentorships,
      totalPosts,
      totalEvents,
      recentSignups
    };

  } catch (error) {
    console.error('Error fetching admin dashboard stats:', error);
    return {
      totalStudents: 0,
      totalAlumni: 0,
      activeMentorships: 0,
      totalPosts: 0,
      totalEvents: 0,
      recentSignups: 0
    };
  }
};

/**
 * Get all users from a specific branch
 */
export const getBranchUsers = async (college: string, branch: string, limitCount: number = 50): Promise<BranchUser[]> => {
  try {
    // Get all batch years for students and alumni in this branch
    const [studentBatchesSnapshot, alumniBatchesSnapshot] = await Promise.all([
      getDocs(collection(db, 'colleges', college, 'branches', branch, 'students')),
      getDocs(collection(db, 'colleges', college, 'branches', branch, 'alumni'))
    ]);

    const users: BranchUser[] = [];

    // Get all students from all batch years
    for (const batchDoc of studentBatchesSnapshot.docs) {
      const batchYear = parseInt(batchDoc.id);
      const usersSnapshot = await getDocs(
        collection(db, 'colleges', college, 'branches', branch, 'students', batchDoc.id, 'users')
      );
      
      usersSnapshot.docs.forEach(doc => {
        const data = doc.data();
        users.push({
          id: doc.id,
          firstName: data.firstName || 'Unknown',
          lastName: data.lastName || 'User',
          email: data.email || 'No email',
          role: 'student',
          batchYear: data.batchYear || batchYear,
          createdAt: data.createdAt?.toDate() || new Date(),
          lastActive: data.lastActive?.toDate(),
          isVerified: data.isVerified || false
        });
      });
    }

    // Get all alumni from all batch years
    for (const batchDoc of alumniBatchesSnapshot.docs) {
      const batchYear = parseInt(batchDoc.id);
      const usersSnapshot = await getDocs(
        collection(db, 'colleges', college, 'branches', branch, 'alumni', batchDoc.id, 'users')
      );
      
      usersSnapshot.docs.forEach(doc => {
        const data = doc.data();
        users.push({
          id: doc.id,
          firstName: data.firstName || 'Unknown',
          lastName: data.lastName || 'User',
          email: data.email || 'No email',
          role: 'alumni',
          batchYear: data.batchYear || batchYear,
          createdAt: data.createdAt?.toDate() || new Date(),
          lastActive: data.lastActive?.toDate(),
          isVerified: data.isVerified || false
        });
      });
    }

    // Sort by creation date (newest first) and limit results
    return users
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limitCount);

  } catch (error) {
    console.error('Error fetching branch users:', error);
    return [];
  }
};

/**
 * Get mentorships involving users from a specific branch
 */
export const getBranchMentorships = async (college: string, branch: string, limitCount: number = 20): Promise<BranchMentorship[]> => {
  try {
    // Get all batch years for students and alumni in this branch
    const [studentBatchesSnapshot, alumniBatchesSnapshot] = await Promise.all([
      getDocs(collection(db as any, 'colleges', college, 'branches', branch, 'students')),
      getDocs(collection(db as any, 'colleges', college, 'branches', branch, 'alumni'))
    ]);

    const branchUserIds: string[] = [];
    
    // Get all student IDs from all batch years
    for (const batchDoc of studentBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db as any, 'colleges', college, 'branches', branch, 'students', batchDoc.id, 'users')
      );
      branchUserIds.push(...usersSnapshot.docs.map(doc => doc.id));
    }

    // Get all alumni IDs from all batch years
    for (const batchDoc of alumniBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db as any, 'colleges', college, 'branches', branch, 'alumni', batchDoc.id, 'users')
      );
      branchUserIds.push(...usersSnapshot.docs.map(doc => doc.id));
    }

    if (branchUserIds.length === 0) {
      return [];
    }

    // Get all mentorships and filter for this branch
    const mentorshipsSnapshot = await getDocs(
      query(collection(db, 'mentorshipRequests'), orderBy('createdAt', 'desc'))
    );

    const branchMentorships: BranchMentorship[] = [];

    mentorshipsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      // Include mentorship if either student or alumni is from this branch
      if (branchUserIds.includes(data.studentId) || branchUserIds.includes(data.alumniId)) {
        branchMentorships.push({
          id: doc.id,
          studentId: data.studentId,
          studentName: data.studentName,
          alumniId: data.alumniId,
          alumniName: data.alumniName,
          status: data.status,
          createdAt: data.createdAt?.toDate() || new Date(),
          message: data.message || ''
        });
      }
    });

    return branchMentorships.slice(0, limitCount);

  } catch (error) {
    console.error('Error fetching branch mentorships:', error);
    return [];
  }
};

/**
 * Get events organized by users from a specific branch
 */
export const getBranchEvents = async (college: string, branch: string, limitCount: number = 10): Promise<BranchEvent[]> => {
  try {
    // Get all batch years for students and alumni in this branch
    const [studentBatchesSnapshot, alumniBatchesSnapshot] = await Promise.all([
      getDocs(collection(db as any, 'colleges', college, 'branches', branch, 'students')),
      getDocs(collection(db as any, 'colleges', college, 'branches', branch, 'alumni'))
    ]);

    const branchUserIds: string[] = [];
    
    // Get all student IDs from all batch years
    for (const batchDoc of studentBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db as any, 'colleges', college, 'branches', branch, 'students', batchDoc.id, 'users')
      );
      branchUserIds.push(...usersSnapshot.docs.map(doc => doc.id));
    }

    // Get all alumni IDs from all batch years
    for (const batchDoc of alumniBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db as any, 'colleges', college, 'branches', branch, 'alumni', batchDoc.id, 'users')
      );
      branchUserIds.push(...usersSnapshot.docs.map(doc => doc.id));
    }

    if (branchUserIds.length === 0) {
      return [];
    }

    // Get all events and filter for this branch
    const eventsSnapshot = await getDocs(
      query(collection(db, 'events'), orderBy('createdAt', 'desc'))
    );

    const branchEvents: BranchEvent[] = [];

    eventsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (branchUserIds.includes(data.organizerId)) {
        branchEvents.push({
          id: doc.id,
          title: data.title,
          organizerId: data.organizerId,
          organizerName: data.organizerName || 'Unknown',
          date: data.date?.toDate() || new Date(),
          location: data.location || '',
          type: data.type || '',
          registeredUsers: data.registeredUsers || [],
          maxParticipants: data.maxParticipants,
          createdAt: data.createdAt?.toDate() || new Date()
        });
      }
    });

    return branchEvents.slice(0, limitCount);

  } catch (error) {
    console.error('Error fetching branch events:', error);
    return [];
  }
};

/**
 * Get posts from users in a specific branch
 */
export const getBranchPosts = async (college: string, branch: string, limitCount: number = 20): Promise<BranchPost[]> => {
  try {
    // Get all batch years for students and alumni in this branch
    const [studentBatchesSnapshot, alumniBatchesSnapshot] = await Promise.all([
      getDocs(collection(db as any, 'colleges', college, 'branches', branch, 'students')),
      getDocs(collection(db as any, 'colleges', college, 'branches', branch, 'alumni'))
    ]);

    const branchUserIds: string[] = [];
    
    // Get all student IDs from all batch years
    for (const batchDoc of studentBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db as any, 'colleges', college, 'branches', branch, 'students', batchDoc.id, 'users')
      );
      branchUserIds.push(...usersSnapshot.docs.map(doc => doc.id));
    }

    // Get all alumni IDs from all batch years
    for (const batchDoc of alumniBatchesSnapshot.docs) {
      const usersSnapshot = await getDocs(
        collection(db as any, 'colleges', college, 'branches', branch, 'alumni', batchDoc.id, 'users')
      );
      branchUserIds.push(...usersSnapshot.docs.map(doc => doc.id));
    }

    if (branchUserIds.length === 0) {
      return [];
    }

    // Get all posts and filter for this branch
    const postsSnapshot = await getDocs(
      query(collection(db, 'posts'), orderBy('createdAt', 'desc'))
    );

    const branchPosts: BranchPost[] = [];

    postsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (branchUserIds.includes(data.authorId)) {
        branchPosts.push({
          id: doc.id,
          authorId: data.authorId,
          authorName: data.authorName || 'Unknown',
          content: data.content || '',
          likesCount: data.likesCount || 0,
          commentsCount: data.commentsCount || 0,
          createdAt: data.createdAt?.toDate() || new Date(),
          visibility: data.visibility || 'college'
        });
      }
    });

    return branchPosts.slice(0, limitCount);

  } catch (error) {
    console.error('Error fetching branch posts:', error);
    return [];
  }
};
