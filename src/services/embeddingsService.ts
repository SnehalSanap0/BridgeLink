/**
 * Enhanced OpenAI Embeddings Service for BridgeLink
 * Handles generation and management of AI embeddings for user profiles
 * Uses real database data including posts, skills, interests, and activities
 */

import { db } from '../firebase/config';
import { doc, updateDoc, getDoc, collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import OpenAI from 'openai';

// Initialize OpenAI client with API key from environment
// Disabled for now - using fallback text similarity matching
const openai = import.meta.env.VITE_OPENAI_API_KEY ? new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true // Note: In production, this should be handled server-side
}) : null;

// Removed MentorWithEmbedding interface - now using direct user data

/**
 * Generate comprehensive user profile text for embedding
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const generateUserProfileText = async (userId: string, userData: any): Promise<string> => {
  try {
    const profileParts: string[] = [];
    
    // Basic profile information
    if (userData.bio) profileParts.push(`Bio: ${userData.bio}`);
    if (userData.skills?.length) profileParts.push(`Skills: ${userData.skills.join(', ')}`);
    if (userData.field_of_interest) profileParts.push(`Field of Interest: ${userData.field_of_interest}`);
    if (userData.location) profileParts.push(`Location: ${userData.location}`);
    if (userData.role) profileParts.push(`Role: ${userData.role}`);
    if (userData.branch) profileParts.push(`Branch: ${userData.branch}`);
    if (userData.college) profileParts.push(`College: ${userData.college}`);
    
    // Get recent posts to understand interests and expertise
    try {
      const postsQuery = query(
        collection(db, 'posts'),
        where('authorId', '==', userId),
        where('isActive', '==', true),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      const postsSnapshot = await getDocs(postsQuery);
      const recentPosts = postsSnapshot.docs.map(doc => doc.data().content).join(' ');
      
      if (recentPosts) {
        profileParts.push(`Recent Posts: ${recentPosts}`);
      }
    } catch {
      // Silently continue if posts cannot be fetched
    }
    
    // Get mentorship activity to understand expertise areas
    if (userData.role === 'alumni') {
      try {
        const mentorshipQuery = query(
          collection(db, 'mentorshipRequests'),
          where('alumniId', '==', userId),
          where('status', '==', 'accepted'),
          limit(5)
        );
        
        const mentorshipSnapshot = await getDocs(mentorshipQuery);
        if (!mentorshipSnapshot.empty) {
          profileParts.push('Experienced mentor with accepted mentorship requests');
        }
      } catch {
        // Silently continue if mentorship data cannot be fetched
      }
    }
    
    // Get event participation to understand interests
    try {
      const eventsQuery = query(
        collection(db, 'events'),
        where('organizer.id', '==', userId),
        limit(5)
      );
      
      const eventsSnapshot = await getDocs(eventsQuery);
      const eventTitles = eventsSnapshot.docs.map(doc => doc.data().title).join(', ');
      
      if (eventTitles) {
        profileParts.push(`Organized Events: ${eventTitles}`);
      }
    } catch {
      // Silently continue if events cannot be fetched
    }
    
    return profileParts.join(' ');
  } catch (error) {
    console.error('Error generating profile text:', error);
    return '';
  }
};

/**
 * Generate embedding for a user profile using OpenAI
 * Uses comprehensive data including posts, activities, and profile information
 */
export const generateUserEmbedding = async (userId: string): Promise<number[] | null> => {
  try {
    // Check if OpenAI is available
    if (!openai || !import.meta.env.VITE_OPENAI_API_KEY) {
      console.log('OpenAI not configured, skipping embedding generation');
      return null;
    }

    // Get user data to create embedding text
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (!userDoc.exists()) {
      console.error('User not found in users collection for embedding generation');
      return null;
    }

    const userData = userDoc.data();
    
    // Generate comprehensive profile text
    const profileText = await generateUserProfileText(userId, userData);
    
    if (!profileText.trim()) {
      return null;
    }

    // Generate embedding using OpenAI
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: profileText,
      encoding_format: 'float'
    });
    
    const embedding = response.data[0].embedding;
    
    // Store embedding in user document
    await updateDoc(doc(db, 'users', userId), {
      embedding: embedding,
      embeddingGeneratedAt: new Date().toISOString(),
      profileTextLength: profileText.length
    });

    return embedding;
  } catch (error) {
    console.error('Error generating user embedding:', error);
    return null;
  }
};

/**
 * Calculate cosine similarity between two vectors
 */
export const calculateCosineSimilarity = (vecA: number[], vecB: number[]): number => {
  let dot = 0.0;
  let normA = 0.0;
  let normB = 0.0;
  
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

// Removed calculateTextSimilarity - now using calculateFastSimilarity directly

/**
 * Fast mentor matching using cached data and optimized algorithms
 * Prioritizes speed over complex AI analysis for better UX
 */
export const findSimilarMentors = async (
  studentId: string,
  options: {
    limit?: number;
    minSimilarity?: number;
    filterByLocation?: boolean;
    filterByAvailability?: boolean;
  } = {}
): Promise<{ mentorId: string; similarity: number }[]> => {
  try {
    const {
      limit = 5,
      minSimilarity = 0.1, // Lower threshold for faster results
      filterByLocation = false,
      filterByAvailability = false
    } = options;

    // Fast mentor matching

    // Get student data
    const studentDoc = await getDoc(doc(db, 'users', studentId));
    if (!studentDoc.exists()) {
      console.warn('Student not found in users collection');
      return [];
    }
    
    const studentData = studentDoc.data();
    if (!studentData?.college || !studentData?.branch) {
      console.error('Student missing college or branch information');
      return [];
    }
    
    // Get mentors using fast query
    const mentors = await getFastMentorList(studentData.college, studentData.branch);
    
    if (mentors.length === 0) {
      return [];
    }

    // Use fast similarity calculation
    const similarities = mentors.map(mentor => {
      const similarity = calculateFastSimilarity(studentData, mentor);
      
      // Apply filters quickly
      if (similarity < minSimilarity) return { mentorId: mentor.id, similarity: 0 };
      if (filterByLocation && studentData.location && mentor.location !== studentData.location) {
        return { mentorId: mentor.id, similarity: 0 };
      }
      if (filterByAvailability && !hasMatchingAvailability(studentData.availability, mentor.availability)) {
        return { mentorId: mentor.id, similarity: 0 };
      }
      
      return { mentorId: mentor.id, similarity };
    });
    
    // Sort and limit results
    const results = similarities
      .filter(item => item.similarity > 0)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
    
    return results;
    
  } catch (error) {
    console.error('Error in fast mentor matching:', error);
    return [];
  }
};

/**
 * Fast similarity calculation without API calls
 * Uses only locally available data for instant results
 */
const calculateFastSimilarity = (studentData: any, mentorData: any): number => {
  let similarity = 0.1; // Base similarity
  
  try {
    // 1. Field of interest match (highest weight)
    if (studentData.field_of_interest && mentorData.field_of_interest) {
      if (studentData.field_of_interest.toLowerCase() === mentorData.field_of_interest.toLowerCase()) {
        similarity += 0.4; // Major boost for same field
      }
    }
    
    // 2. Skills overlap (medium weight)
    if (studentData.skills?.length && mentorData.skills?.length) {
      const studentSkills = new Set(studentData.skills.map((s: string) => s.toLowerCase()));
      const mentorSkills = new Set(mentorData.skills.map((s: string) => s.toLowerCase()));
      const commonSkills = new Set([...studentSkills].filter(skill => mentorSkills.has(skill)));
      const skillSimilarity = commonSkills.size / Math.max(studentSkills.size, mentorSkills.size);
      similarity += skillSimilarity * 0.3;
    }
    
    // 3. Location match (small weight)
    if (studentData.location && mentorData.location) {
      if (studentData.location.toLowerCase() === mentorData.location.toLowerCase()) {
        similarity += 0.15;
      }
    }
    
    // 4. Branch match (already filtered, but add small boost)
    if (studentData.branch === mentorData.branch) {
      similarity += 0.1;
    }
    
    // 5. Experience boost (if mentor has mentorship history)
    if (mentorData.mentorshipCount && mentorData.mentorshipCount > 0) {
      similarity += Math.min(mentorData.mentorshipCount * 0.05, 0.15);
    }
    
    // 6. Activity boost (if mentor has recent posts)
    if (mentorData.postsCount && mentorData.postsCount > 0) {
      similarity += Math.min(mentorData.postsCount * 0.02, 0.1);
    }
    
    // 7. Bio similarity (simple word matching)
    if (studentData.bio && mentorData.bio) {
      const studentWords = new Set(studentData.bio.toLowerCase().split(/\s+/).filter((w: string) => w.length > 3));
      const mentorWords = new Set(mentorData.bio.toLowerCase().split(/\s+/).filter((w: string) => w.length > 3));
      const commonWords = new Set([...studentWords].filter(word => mentorWords.has(word)));
      if (studentWords.size > 0 && mentorWords.size > 0) {
        const bioSimilarity = commonWords.size / Math.max(studentWords.size, mentorWords.size);
        similarity += bioSimilarity * 0.1;
      }
    }
    
    return Math.min(similarity, 1.0); // Cap at 100%
  } catch (error) {
    console.error('Error in fast similarity calculation:', error);
    return 0.1;
  }
};

/**
 * Fast mentor list retrieval with minimal database calls
 */
const getFastMentorList = async (college: string, branch: string): Promise<any[]> => {
  try {
    // Single query to get all alumni from flat users collection
    const alumniQuery = query(
      collection(db, 'users'),
      where('role', '==', 'alumni'),
      where('college', '==', college),
      where('branch', '==', branch),
      limit(20) // Limit for performance
    );
    
    const alumniSnapshot = await getDocs(alumniQuery);
    return alumniSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error fetching fast mentor list:', error);
    return [];
  }
};

// Removed getMentorsWithEmbeddings - now using getFastMentorList for better performance

/**
 * Helper function to check if there's any overlap in availability
 */
const hasMatchingAvailability = (studentAvail: string[], mentorAvail: string[]): boolean => {
  if (!studentAvail || !mentorAvail || studentAvail.length === 0 || mentorAvail.length === 0) {
    return true; // No availability constraints
  }
  
  return studentAvail.some(day => mentorAvail.includes(day));
};

/**
 * Generate embeddings for all users in the flat users collection
 * This can be used to populate embeddings for existing users
 */
export const generateEmbeddingsForAllUsers = async (): Promise<{ success: number; failed: number; total: number }> => {
  try {
    // Check if OpenAI is available
    if (!openai || !import.meta.env.VITE_OPENAI_API_KEY) {
      console.log('OpenAI not configured, skipping bulk embedding generation');
      return { success: 0, failed: 0, total: 0 };
    }

    // Get all users from the flat users collection
    const usersSnapshot = await getDocs(collection(db, 'users'));
    const users = usersSnapshot.docs;
    
    let success = 0;
    let failed = 0;
    
    // Process users in batches to avoid overwhelming the API
    const batchSize = 5;
    for (let i = 0; i < users.length; i += batchSize) {
      const batch = users.slice(i, i + batchSize);
      
      // Processing batch silently
      
      const batchPromises = batch.map(async (userDoc) => {
        try {
          const userData = userDoc.data();
          
          // Skip if user already has an embedding that's recent (less than 30 days old)
          if (userData.embedding && userData.embeddingGeneratedAt) {
            const embeddingDate = new Date(userData.embeddingGeneratedAt);
            const daysSinceGeneration = (Date.now() - embeddingDate.getTime()) / (1000 * 60 * 60 * 24);
            if (daysSinceGeneration < 30) {
              return { success: true, userId: userDoc.id };
            }
          }
          
          const embedding = await generateUserEmbedding(userDoc.id);
          
          if (embedding) {
            return { success: true, userId: userDoc.id };
          } else {
            return { success: false, userId: userDoc.id };
          }
        } catch (error) {
          console.error(`Error processing user ${userDoc.id}:`, error);
          return { success: false, userId: userDoc.id };
        }
      });
      
      const batchResults = await Promise.all(batchPromises);
      
      // Count successes and failures
      batchResults.forEach(result => {
        if (result.success) {
          success++;
        } else {
          failed++;
        }
      });
      
      // Add a small delay between batches to be respectful to the API
      if (i + batchSize < users.length) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    return {
      success,
      failed,
      total: users.length
    };
  } catch (error) {
    console.error('Error in bulk embedding generation:', error);
    throw error;
  }
};

/**
 * Generate embedding for a specific user by ID
 * Useful for updating individual user embeddings
 */
export const generateEmbeddingForUser = async (userId: string): Promise<boolean> => {
  try {
    const embedding = await generateUserEmbedding(userId);
    
    if (embedding) {
      return true;
    } else {
      return false;
    }
  } catch (error) {
    console.error(`Error generating embedding for user ${userId}:`, error);
    return false;
  }
};