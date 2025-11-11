import { db } from '../firebase/config';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  getDocs, 
  getDoc,
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  onSnapshot,
  // Timestamp removed
} from 'firebase/firestore';
import type { 
  MentorshipRequest, 
  Mentorship, 
  Chat, 
  ChatMessage, 
  CreateMentorshipRequestData,
  // MentorshipFilters removed
  MentorshipStats,
  MentorMatch
} from '../types/mentorship';
import { notificationService } from './notificationService';
import { findSimilarMentors, generateUserEmbedding } from './embeddingsService';

/* eslint-disable @typescript-eslint/no-explicit-any */

export class MentorshipService {
  /**
   * Create a new mentorship request
   */
  static async createMentorshipRequest(
    studentId: string,
    studentData: any,
    alumniData: any,
    requestData: CreateMentorshipRequestData
  ): Promise<string> {
    try {
      const requestDoc = {
        studentId,
        studentName: `${studentData.firstName} ${studentData.lastName}`,
        studentEmail: studentData.email,
        studentCollege: studentData.college,
        studentBranch: studentData.branch,
        studentBatchYear: studentData.batchYear,
        alumniId: requestData.alumniId,
        alumniName: `${alumniData.firstName} ${alumniData.lastName}`,
        alumniEmail: alumniData.email,
        alumniCollege: alumniData.college,
        alumniBranch: alumniData.branch,
        alumniBatchYear: alumniData.batchYear,
        message: requestData.message,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'mentorshipRequests'), requestDoc);
      
      // Create notification for the alumni
      await notificationService.createMentorshipRequestNotification(
        requestData.alumniId,
        studentId,
        requestDoc.studentName,
        docRef.id
      );
      
      return docRef.id;
    } catch (error) {
      console.error('Error creating mentorship request:', error);
      throw new Error('Failed to create mentorship request');
    }
  }

  /**
   * Get mentorship requests for an alumni (received requests)
   */
  static async getMentorshipRequestsForAlumni(alumniId: string): Promise<MentorshipRequest[]> {
    try {
      const q = query(
        collection(db, 'mentorshipRequests'),
        where('alumniId', '==', alumniId),
        orderBy('createdAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        respondedAt: doc.data().respondedAt?.toDate()
      })) as MentorshipRequest[];
    } catch (error) {
      console.error('Error fetching mentorship requests for alumni:', error);
      throw new Error('Failed to fetch mentorship requests');
    }
  }

  /**
   * Get mentorship requests sent by a student
   */
  static async getMentorshipRequestsForStudent(studentId: string): Promise<MentorshipRequest[]> {
    try {
      const q = query(
        collection(db, 'mentorshipRequests'),
        where('studentId', '==', studentId),
        orderBy('createdAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date(),
        respondedAt: doc.data().respondedAt?.toDate()
      })) as MentorshipRequest[];
    } catch (error) {
      console.error('Error fetching mentorship requests for student:', error);
      throw new Error('Failed to fetch mentorship requests');
    }
  }

  /**
   * Respond to a mentorship request (accept/reject)
   */
  static async respondToMentorshipRequest(
    requestId: string, 
    status: 'accepted' | 'rejected'
  ): Promise<string | null> {
    try {
      const requestRef = doc(db, 'mentorshipRequests', requestId);
      
      await updateDoc(requestRef, {
        status,
        respondedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      // If accepted, create a mentorship and chat
      if (status === 'accepted') {
        const requestDoc = await getDoc(requestRef);
        const requestData = requestDoc.data();
        
        if (requestData) {
          // Create chat first
          const chatDoc = {
            studentId: requestData.studentId,
            alumniId: requestData.alumniId,
            studentName: requestData.studentName,
            alumniName: requestData.alumniName,
            unreadCount: {
              student: 0,
              alumni: 0
            },
            createdAt: serverTimestamp()
          };
          
          const chatRef = await addDoc(collection(db, 'chats'), chatDoc);
          
          // Create mentorship
          const mentorshipDoc = {
            studentId: requestData.studentId,
            alumniId: requestData.alumniId,
            requestId,
            chatId: chatRef.id,
            isActive: true,
            createdAt: serverTimestamp()
          };
          
          const mentorshipRef = await addDoc(collection(db, 'mentorships'), mentorshipDoc);
          
          // Update chat with mentorship ID
          await updateDoc(chatRef, {
            mentorshipId: mentorshipRef.id
          });
          
          // Create notification for student about acceptance
          await notificationService.createMentorshipAcceptedNotification(
            requestData.studentId,
            requestData.alumniId,
            requestData.alumniName,
            requestId
          );
          
          return chatRef.id;
        }
      } else if (status === 'rejected') {
        // Create notification for student about rejection
        const requestDoc = await getDoc(requestRef);
        const requestData = requestDoc.data();
        
        if (requestData) {
          await notificationService.createMentorshipRejectedNotification(
            requestData.studentId,
            requestData.alumniId,
            requestData.alumniName,
            requestId
          );
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error responding to mentorship request:', error);
      throw new Error('Failed to respond to mentorship request');
    }
  }

  /**
   * Get active mentorships for a user
   */
  static async getActiveMentorships(userId: string, role: 'student' | 'alumni'): Promise<Mentorship[]> {
    try {
      const field = role === 'student' ? 'studentId' : 'alumniId';
      const q = query(
        collection(db, 'mentorships'),
        where(field, '==', userId),
        where('isActive', '==', true)
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        lastMessageAt: doc.data().lastMessageAt?.toDate()
      })) as Mentorship[];
    } catch (error) {
      console.error('Error fetching active mentorships:', error);
      throw new Error('Failed to fetch active mentorships');
    }
  }

  /**
   * Get chats for a user
   */
  static async getChatsForUser(userId: string, role: 'student' | 'alumni'): Promise<Chat[]> {
    try {
      const field = role === 'student' ? 'studentId' : 'alumniId';
      const q = query(
        collection(db, 'chats'),
        where(field, '==', userId),
        orderBy('createdAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        lastMessageAt: doc.data().lastMessageAt?.toDate()
      })) as Chat[];
    } catch (error) {
      console.error('Error fetching chats:', error);
      throw new Error('Failed to fetch chats');
    }
  }

  /**
   * Send a message in a chat
   */
  static async sendMessage(
    chatId: string,
    senderId: string,
    senderName: string,
    senderRole: 'student' | 'alumni',
    message: string
  ): Promise<string> {
    try {
      // Add message to chat
      const messageDoc = {
        chatId,
        senderId,
        senderName,
        senderRole,
        message,
        timestamp: serverTimestamp(),
        isRead: false
      };
      
      const messageRef = await addDoc(collection(db, 'chats', chatId, 'messages'), messageDoc);
      
      // Update chat with last message info
      const otherRole = senderRole === 'student' ? 'alumni' : 'student';
      await updateDoc(doc(db, 'chats', chatId), {
        lastMessage: message,
        lastMessageAt: serverTimestamp(),
        [`unreadCount.${otherRole}`]: (await this.getUnreadCount(chatId, otherRole)) + 1
      });
      
      return messageRef.id;
    } catch (error) {
      console.error('Error sending message:', error);
      throw new Error('Failed to send message');
    }
  }

  /**
   * Get messages for a chat
   */
  static async getMessages(chatId: string): Promise<ChatMessage[]> {
    try {
      const q = query(
        collection(db, 'chats', chatId, 'messages'),
        orderBy('timestamp', 'asc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date()
      })) as ChatMessage[];
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw new Error('Failed to fetch messages');
    }
  }

  /**
   * Mark messages as read
   */
  static async markMessagesAsRead(chatId: string, _userId: string, role: 'student' | 'alumni'): Promise<void> {
    try {
      await updateDoc(doc(db, 'chats', chatId), {
        [`unreadCount.${role}`]: 0
      });
    } catch (error) {
      console.error('Error marking messages as read:', error);
      throw new Error('Failed to mark messages as read');
    }
  }

  /**
   * Get unread count for a user in a chat
   */
  private static async getUnreadCount(chatId: string, role: 'student' | 'alumni'): Promise<number> {
    try {
      const chatDoc = await getDoc(doc(db, 'chats', chatId));
      const chatData = chatDoc.data();
      return chatData?.unreadCount?.[role] || 0;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Subscribe to real-time messages for a chat
   */
  static subscribeToMessages(
    chatId: string, 
    callback: (messages: ChatMessage[]) => void
  ): () => void {
    const q = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('timestamp', 'asc')
    );
    
    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date()
      })) as ChatMessage[];
      
      callback(messages);
    });
  }

  /**
   * Subscribe to real-time chats for a user
   */
  static subscribeToChats(
    userId: string,
    role: 'student' | 'alumni',
    callback: (chats: Chat[]) => void
  ): () => void {
    const field = role === 'student' ? 'studentId' : 'alumniId';
    const q = query(
      collection(db, 'chats'),
      where(field, '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    return onSnapshot(q, (snapshot) => {
      const chats = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        lastMessageAt: doc.data().lastMessageAt?.toDate()
      })) as Chat[];
      
      callback(chats);
    });
  }

  /**
   * Get mentorship statistics for a user
   */
  static async getMentorshipStats(userId: string, role: 'student' | 'alumni'): Promise<MentorshipStats> {
    try {
      const field = role === 'student' ? 'studentId' : 'alumniId';
      
      // Get all requests
      const requestsQuery = query(
        collection(db, 'mentorshipRequests'),
        where(field, '==', userId)
      );
      
      const requestsSnapshot = await getDocs(requestsQuery);
      const requests = requestsSnapshot.docs.map(doc => doc.data());
      
      // Get active mentorships
      const mentorshipsQuery = query(
        collection(db, 'mentorships'),
        where(field, '==', userId),
        where('isActive', '==', true)
      );
      
      const mentorshipsSnapshot = await getDocs(mentorshipsQuery);
      
      return {
        totalRequests: requests.length,
        pendingRequests: requests.filter(r => r.status === 'pending').length,
        acceptedRequests: requests.filter(r => r.status === 'accepted').length,
        rejectedRequests: requests.filter(r => r.status === 'rejected').length,
        activeMentorships: mentorshipsSnapshot.docs.length
      };
    } catch (error) {
      console.error('Error fetching mentorship stats:', error);
      return {
        totalRequests: 0,
        pendingRequests: 0,
        acceptedRequests: 0,
        rejectedRequests: 0,
        activeMentorships: 0
      };
    }
  }

  /**
   * Check if a mentorship request already exists between student and alumni
   */
  static async checkExistingRequest(studentId: string, alumniId: string): Promise<boolean> {
    try {
      const q = query(
        collection(db, 'mentorshipRequests'),
        where('studentId', '==', studentId),
        where('alumniId', '==', alumniId),
        where('status', 'in', ['pending', 'accepted'])
      );
      
      const snapshot = await getDocs(q);
      return !snapshot.empty;
    } catch (error) {
      console.error('Error checking existing request:', error);
      return false;
    }
  }

  /**
   * Find AI-matched mentors for a student based on profile similarity
   */
  static async findMatchingMentors(
    studentId: string,
    options: {
      limit?: number;
      filterByLocation?: boolean;
      filterByAvailability?: boolean;
    } = {}
  ): Promise<MentorMatch[]> {
    try {
      const {
        limit = 5,
        filterByLocation = false,
        filterByAvailability = false
      } = options;

      // Get student data from flat users collection
      console.log('Looking for student with ID:', studentId);
      const studentDoc = await getDoc(doc(db, 'users', studentId));
      
      let studentData;
      if (!studentDoc.exists()) {
        console.warn('Student not found in flat users collection, this is expected for the current database structure');
        // For now, return empty array since we need the flat structure for AI matching
        return [];
      } else {
        studentData = studentDoc.data();
        console.log('Student data:', studentData);
        if (!studentData || !studentData.college || !studentData.branch) {
          console.error('Student missing college or branch information:', studentData);
          throw new Error('Student missing college or branch information');
        }
      }
      
      // Find similar mentors using AI embeddings
      const mentorMatches = await findSimilarMentors(studentId, {
        limit,
        filterByLocation,
        filterByAvailability
      });
      
      // Enrich mentor data with profile information
      const enrichedMatches: MentorMatch[] = [];
      
      for (const match of mentorMatches) {
        const mentorDoc = await getDoc(doc(db, 'users', match.mentorId));
        if (mentorDoc.exists()) {
          const mentorData = mentorDoc.data();
          enrichedMatches.push({
            mentorId: match.mentorId,
            mentorName: `${mentorData.firstName} ${mentorData.lastName}`,
            similarity: match.similarity,
            college: mentorData.college,
            branch: mentorData.branch,
            location: mentorData.location,
            skills: mentorData.skills,
            field_of_interest: mentorData.field_of_interest
          });
        }
      }
      
      return enrichedMatches;
    } catch (error) {
      console.error('Error finding matching mentors:', error);
      return [];
    }
  }

  /**
   * Generate or update embedding for a user
   */
  static async updateUserEmbedding(userId: string): Promise<boolean> {
    try {
      const embedding = await generateUserEmbedding(userId);
      return embedding !== null;
    } catch (error) {
      console.error('Error updating user embedding:', error);
      return false;
    }
  }
}
