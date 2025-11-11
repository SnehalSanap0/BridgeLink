import { collection, query, getDocs, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase/config';
import { getOverallLeaders } from './leaderboardService';

export interface DashboardStats {
  mentorshipRequests: number;
  acceptedMentorships: number;
  pendingRequests: number;
  postsCreated: number;
  eventsCreated: number;
  totalPoints: number;
  rank: number;
  badges: string[];
}

export interface RecentActivity {
  id: string;
  type: 'mentorship_request' | 'mentorship_accepted' | 'post_created' | 'event_created' | 'event_registered';
  title: string;
  description: string;
  timestamp: Date;
  userId?: string;
  userName?: string;
}

export interface MentorshipRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentBranch: string;
  studentBatchYear: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
}

export interface UpcomingEvent {
  id: string;
  title: string;
  date: Date;
  time: string;
  location: string;
  type: string;
  registeredCount: number;
  maxParticipants?: number;
}

/**
 * Get dashboard statistics for an alumni user
 */
export const getAlumniDashboardStats = async (userId: string): Promise<DashboardStats> => {
  try {
    // Batch fetch all data
    const [mentorshipsSnapshot, postsSnapshot, eventsSnapshot] = await Promise.all([
      getDocs(query(collection(db, 'mentorshipRequests'), where('alumniId', '==', userId))),
      getDocs(query(collection(db, 'posts'), where('authorId', '==', userId))),
      getDocs(query(collection(db, 'events'), where('organizerId', '==', userId)))
    ]);

    // Calculate mentorship stats
    let mentorshipRequests = 0;
    let acceptedMentorships = 0;
    let pendingRequests = 0;

    mentorshipsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      mentorshipRequests++;
      if (data.status === 'accepted') {
        acceptedMentorships++;
      } else if (data.status === 'pending') {
        pendingRequests++;
      }
    });

    // Calculate posts and events
    const postsCreated = postsSnapshot.size;
    const eventsCreated = eventsSnapshot.size;

    // Get user's rank and points from leaderboard
    const leaderboard = await getOverallLeaders(100);
    const userEntry = leaderboard.find(entry => entry.id === userId);
    const totalPoints = userEntry?.points || 0;
    const rank = leaderboard.findIndex(entry => entry.id === userId) + 1;
    const badges = userEntry?.badges || [];

    return {
      mentorshipRequests,
      acceptedMentorships,
      pendingRequests,
      postsCreated,
      eventsCreated,
      totalPoints,
      rank: rank > 0 ? rank : 0,
      badges
    };
  } catch (error) {
    console.error('Error fetching alumni dashboard stats:', error);
    return {
      mentorshipRequests: 0,
      acceptedMentorships: 0,
      pendingRequests: 0,
      postsCreated: 0,
      eventsCreated: 0,
      totalPoints: 0,
      rank: 0,
      badges: []
    };
  }
};

/**
 * Get recent activities for an alumni user
 */
export const getAlumniRecentActivities = async (userId: string): Promise<RecentActivity[]> => {
  try {
    const activities: RecentActivity[] = [];

    // Get recent mentorship requests
    const mentorshipsSnapshot = await getDocs(
      query(
        collection(db, 'mentorshipRequests'),
        where('alumniId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(5)
      )
    );

    mentorshipsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      activities.push({
        id: doc.id,
        type: data.status === 'accepted' ? 'mentorship_accepted' : 'mentorship_request',
        title: data.status === 'accepted' ? 'Mentorship accepted' : 'New mentorship request',
        description: `${data.status === 'accepted' ? 'Started mentoring' : 'Request from'} ${data.studentName}`,
        timestamp: data.createdAt?.toDate() || new Date(),
        userId: data.studentId,
        userName: data.studentName
      });
    });

    // Get recent posts
    const postsSnapshot = await getDocs(
      query(
        collection(db, 'posts'),
        where('authorId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(3)
      )
    );

    postsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      activities.push({
        id: doc.id,
        type: 'post_created',
        title: 'Created new post',
        description: data.content?.substring(0, 50) + '...' || 'Shared an update',
        timestamp: data.createdAt?.toDate() || new Date()
      });
    });

    // Get recent events
    const eventsSnapshot = await getDocs(
      query(
        collection(db, 'events'),
        where('organizerId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(3)
      )
    );

    eventsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      activities.push({
        id: doc.id,
        type: 'event_created',
        title: 'Created new event',
        description: data.title || 'Organized an event',
        timestamp: data.createdAt?.toDate() || new Date()
      });
    });

    // Sort by timestamp and return top 5
    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 5);

  } catch (error) {
    console.error('Error fetching recent activities:', error);
    return [];
  }
};

/**
 * Get pending mentorship requests for an alumni user
 */
export const getPendingMentorshipRequests = async (userId: string): Promise<MentorshipRequest[]> => {
  try {
    const snapshot = await getDocs(
      query(
        collection(db, 'mentorshipRequests'),
        where('alumniId', '==', userId),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc'),
        limit(5)
      )
    );

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date()
    } as MentorshipRequest));

  } catch (error) {
    console.error('Error fetching pending mentorship requests:', error);
    return [];
  }
};

/**
 * Get upcoming events
 */
export const getUpcomingEvents = async (limitCount: number = 5): Promise<UpcomingEvent[]> => {
  try {
    const snapshot = await getDocs(
      query(
        collection(db, 'events'),
        where('date', '>=', new Date()),
        orderBy('date', 'asc'),
        limit(limitCount)
      )
    );

    return snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title,
        date: data.date?.toDate() || new Date(),
        time: data.time || '',
        location: data.location || '',
        type: data.type || '',
        registeredCount: data.registeredUsers?.length || 0,
        maxParticipants: data.maxParticipants
      };
    });

  } catch (error) {
    console.error('Error fetching upcoming events:', error);
    return [];
  }
};

/**
 * Get dashboard statistics for a student user
 */
export const getStudentDashboardStats = async (userId: string): Promise<{
  mentorshipRequests: number;
  activeMentorships: number;
  eventsRegistered: number;
  postsCreated: number;
  totalPoints: number;
  rank: number;
}> => {
  try {
    // Get mentorship requests sent by student
    const mentorshipsSnapshot = await getDocs(
      query(collection(db, 'mentorshipRequests'), where('studentId', '==', userId))
    );

    let mentorshipRequests = 0;
    let activeMentorships = 0;

    mentorshipsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      mentorshipRequests++;
      if (data.status === 'accepted') {
        activeMentorships++;
      }
    });

    // Get posts created by student
    const postsSnapshot = await getDocs(
      query(collection(db, 'posts'), where('authorId', '==', userId))
    );
    const postsCreated = postsSnapshot.size;

    // Get events registered by student
    const eventsSnapshot = await getDocs(collection(db, 'events'));
    let eventsRegistered = 0;
    
    eventsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      if (data.registeredUsers && data.registeredUsers.includes(userId)) {
        eventsRegistered++;
      }
    });

    // Calculate points (simplified for students)
    const totalPoints = (activeMentorships * 10) + (postsCreated * 5) + (eventsRegistered * 3);

    return {
      mentorshipRequests,
      activeMentorships,
      eventsRegistered,
      postsCreated,
      totalPoints,
      rank: 0 // Students don't have ranks in leaderboard
    };

  } catch (error) {
    console.error('Error fetching student dashboard stats:', error);
    return {
      mentorshipRequests: 0,
      activeMentorships: 0,
      eventsRegistered: 0,
      postsCreated: 0,
      totalPoints: 0,
      rank: 0
    };
  }
};
