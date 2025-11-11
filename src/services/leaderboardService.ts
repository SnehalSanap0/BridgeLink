import { collection, query, getDocs, where } from 'firebase/firestore';
import { db } from '../firebase/config';

// Simple cache for leaderboard data (5 minute cache)
let leaderboardCache: { data: LeaderboardEntry[]; timestamp: number } | null = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export interface LeaderboardEntry {
  id: string;
  name: string;
  initials?: string;
  points: number;
  badges?: string[];
  college?: string;
  role?: string;
  photoUrl?: string;
  mentorshipCount?: number;
  postsCount?: number;
  likesReceived?: number;
  eventsOrganized?: number;
}

interface UserStats {
  mentorshipRequests: number;
  acceptedMentorships: number;
  postsCreated: number;
  likesReceived: number;
  commentsReceived: number;
  eventsCreated: number;
  eventRegistrations: number;
}

// Points system configuration
const POINTS_CONFIG = {
  MENTORSHIP_ACCEPTED: 50,
  MENTORSHIP_REQUEST_SENT: 10,
  POST_CREATED: 15,
  LIKE_RECEIVED: 2,
  COMMENT_RECEIVED: 5,
  EVENT_CREATED: 30,
  EVENT_REGISTERED: 5,
  SOCIAL_ENGAGEMENT_BONUS: 10, // Bonus for high engagement posts
};

// Badge thresholds
const BADGE_THRESHOLDS = {
  TOP_MENTOR: 3, // 3+ accepted mentorships
  ACTIVE_CONTRIBUTOR: 10, // 10+ posts
  SOCIAL_STAR: 50, // 50+ likes received
  EVENT_ORGANIZER: 2, // 2+ events created
  COMMUNITY_LEADER: 100, // 100+ total points
  RISING_STAR: 25, // 25+ total points (for newer users)
};

/**
 * Calculate user statistics from pre-fetched data (OPTIMIZED)
 */
function calculateUserStatsFromData(
  userId: string, 
  allMentorships: { id: string; alumniId?: string; status?: string; [key: string]: any }[], 
  allPosts: { id: string; authorId?: string; likesCount?: number; commentsCount?: number; [key: string]: any }[], 
  allEvents: { id: string; organizerId?: string; registeredUsers?: string[]; [key: string]: any }[]
): UserStats {
  const stats: UserStats = {
    mentorshipRequests: 0,
    acceptedMentorships: 0,
    postsCreated: 0,
    likesReceived: 0,
    commentsReceived: 0,
    eventsCreated: 0,
    eventRegistrations: 0,
  };

  // Process mentorships
  allMentorships.forEach((mentorship) => {
    if (mentorship.alumniId === userId) {
      stats.mentorshipRequests++;
      if (mentorship.status === 'accepted') {
        stats.acceptedMentorships++;
      }
    }
  });

  // Process posts
  allPosts.forEach((post) => {
    if (post.authorId === userId) {
      stats.postsCreated++;
      stats.likesReceived += post.likesCount || 0;
      stats.commentsReceived += post.commentsCount || 0;
    }
  });

  // Process events
  allEvents.forEach((event) => {
    if (event.organizerId === userId) {
      stats.eventsCreated++;
    }
    if (event.registeredUsers && event.registeredUsers.includes(userId)) {
      stats.eventRegistrations++;
    }
  });

  return stats;
}

/**
 * Calculate points based on user statistics
 */
function calculatePoints(stats: UserStats): number {
  let points = 0;
  
  points += stats.acceptedMentorships * POINTS_CONFIG.MENTORSHIP_ACCEPTED;
  points += stats.mentorshipRequests * POINTS_CONFIG.MENTORSHIP_REQUEST_SENT;
  points += stats.postsCreated * POINTS_CONFIG.POST_CREATED;
  points += stats.likesReceived * POINTS_CONFIG.LIKE_RECEIVED;
  points += stats.commentsReceived * POINTS_CONFIG.COMMENT_RECEIVED;
  points += stats.eventsCreated * POINTS_CONFIG.EVENT_CREATED;
  points += stats.eventRegistrations * POINTS_CONFIG.EVENT_REGISTERED;
  
  // Bonus for high engagement posts
  if (stats.postsCreated > 0) {
    const avgLikesPerPost = stats.likesReceived / stats.postsCreated;
    if (avgLikesPerPost > 10) {
      points += POINTS_CONFIG.SOCIAL_ENGAGEMENT_BONUS;
    }
  }
  
  return points;
}

/**
 * Determine badges based on user statistics
 */
function calculateBadges(stats: UserStats, points: number): string[] {
  const badges: string[] = [];
  
  if (stats.acceptedMentorships >= BADGE_THRESHOLDS.TOP_MENTOR) {
    badges.push('Top Mentor');
  }
  
  if (stats.postsCreated >= BADGE_THRESHOLDS.ACTIVE_CONTRIBUTOR) {
    badges.push('Active Contributor');
  }
  
  if (stats.likesReceived >= BADGE_THRESHOLDS.SOCIAL_STAR) {
    badges.push('Social Star');
  }
  
  if (stats.eventsCreated >= BADGE_THRESHOLDS.EVENT_ORGANIZER) {
    badges.push('Event Organizer');
  }
  
  if (points >= BADGE_THRESHOLDS.COMMUNITY_LEADER) {
    badges.push('Community Leader');
  } else if (points >= BADGE_THRESHOLDS.RISING_STAR) {
    badges.push('Rising Star');
  }
  
  // Add role-specific badges
  if (stats.acceptedMentorships > 0) {
    badges.push('Mentor');
  }
  
  if (stats.postsCreated > 0) {
    badges.push('Content Creator');
  }
  
  return badges;
}

/**
 * Get overall leaders based on total points
 */
export const getOverallLeaders = async (limitCount: number = 10): Promise<LeaderboardEntry[]> => {
  try {
    // Check cache first
    if (leaderboardCache && Date.now() - leaderboardCache.timestamp < CACHE_DURATION) {
      return leaderboardCache.data.slice(0, limitCount);
    }
    
    // BATCH FETCH ALL DATA AT ONCE (instead of per-user queries)
    const [alumniSnapshot, mentorshipsSnapshot, postsSnapshot, eventsSnapshot] = await Promise.all([
      getDocs(query(collection(db, 'users'), where('role', '==', 'alumni'))),
      getDocs(collection(db, 'mentorshipRequests')),
      getDocs(collection(db, 'posts')),
      getDocs(collection(db, 'events'))
    ]);
    
    // If no alumni found, return empty array
    if (alumniSnapshot.size === 0) {
      return [];
    }
    
    // Convert snapshots to arrays for faster processing
    const allMentorships = mentorshipsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const allPosts = postsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const allEvents = eventsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    const leaders: LeaderboardEntry[] = [];
    
    // Process each alumni user (much faster now)
    alumniSnapshot.docs.forEach((userDoc) => {
      const userData = userDoc.data();
      
      // Calculate stats using pre-fetched data
      const stats = calculateUserStatsFromData(userDoc.id, allMentorships, allPosts, allEvents);
      const points = calculatePoints(stats);
      const badges = calculateBadges(stats, points);
      
      const userEntry = {
        id: userDoc.id,
        name: `${userData.firstName} ${userData.lastName}`,
        initials: `${userData.firstName?.[0] || ''}${userData.lastName?.[0] || ''}`.toUpperCase(),
        points,
        badges,
        college: userData.college,
        role: userData.role,
        photoUrl: userData.photoUrl,
        mentorshipCount: stats.acceptedMentorships,
        postsCount: stats.postsCreated,
        likesReceived: stats.likesReceived,
        eventsOrganized: stats.eventsCreated,
      };
      
      leaders.push(userEntry);
    });
    
    // Sort by points
    const sortedLeaders = leaders.sort((a, b) => b.points - a.points);
    
    // Cache the results
    leaderboardCache = {
      data: sortedLeaders,
      timestamp: Date.now()
    };
    
    // Return top leaders
    return sortedLeaders.slice(0, limitCount);
      
  } catch (error) {
    console.error('❌ Error fetching leaderboard:', error);
    return [];
  }
};

/**
 * Get top mentors based on mentorship activity
 */
export const getTopMentors = async (limitCount: number = 10): Promise<LeaderboardEntry[]> => {
  try {
    const allLeaders = await getOverallLeaders(50); // Get more to filter
    
    // Filter and sort by mentorship activity
    return allLeaders
      .filter(leader => (leader.mentorshipCount || 0) > 0)
      .sort((a, b) => (b.mentorshipCount || 0) - (a.mentorshipCount || 0))
      .slice(0, limitCount);
      
  } catch (error) {
    console.error('Error fetching top mentors:', error);
    return [];
  }
};

/**
 * Get top content creators based on social media activity
 */
export const getBlogCreators = async (limitCount: number = 10): Promise<LeaderboardEntry[]> => {
  try {
    const allLeaders = await getOverallLeaders(50); // Get more to filter
    
    // Filter and sort by content creation activity
    return allLeaders
      .filter(leader => (leader.postsCount || 0) > 0)
      .sort((a, b) => {
        // Sort by engagement (posts * likes received)
        const aEngagement = (a.postsCount || 0) * (a.likesReceived || 0);
        const bEngagement = (b.postsCount || 0) * (b.likesReceived || 0);
        return bEngagement - aEngagement;
      })
      .slice(0, limitCount);
      
  } catch (error) {
    console.error('Error fetching blog creators:', error);
    return [];
  }
};

/**
 * Update user points (for future real-time updates)
 */
export const updateUserPoints = async (_userId: string, _additionalPoints: number): Promise<void> => {
  try {
    // This would be implemented when we add a points field to user documents
  } catch (error) {
    console.error('Error updating user points:', error);
  }
};

/**
 * Add badge to user (for future implementation)
 */
export const addUserBadge = async (_userId: string, _badge: string): Promise<void> => {
  try {
    // This would be implemented when we add a badges field to user documents
  } catch (error) {
    console.error('Error adding user badge:', error);
  }
};
