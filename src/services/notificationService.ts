import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  getDoc,
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase/config';
import type { Notification, CreateNotificationData, NotificationPreferences } from '../types/notification';

class NotificationService {
  private notificationsCollection = collection(db, 'notifications');
  private preferencesCollection = collection(db, 'notificationPreferences');

  // Create a new notification
  async createNotification(notificationData: CreateNotificationData): Promise<string> {
    try {
      const notification = {
        ...notificationData,
        isRead: false,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      };

      const docRef = await addDoc(this.notificationsCollection, notification);
      return docRef.id;
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  // Get notifications for a specific user
  async getUserNotifications(userId: string, limitCount: number = 20): Promise<Notification[]> {
    try {
      const q = query(
        this.notificationsCollection,
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as Notification[];
    } catch (error) {
      console.error('Error getting user notifications:', error);
      throw error;
    }
  }

  // Get unread notification count for a user
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const q = query(
        this.notificationsCollection,
        where('userId', '==', userId),
        where('isRead', '==', false)
      );

      const querySnapshot = await getDocs(q);
      return querySnapshot.size;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  // Mark notification as read
  async markAsRead(notificationId: string): Promise<void> {
    try {
      const notificationRef = doc(this.notificationsCollection, notificationId);
      await updateDoc(notificationRef, {
        isRead: true,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  // Mark all notifications as read for a user
  async markAllAsRead(userId: string): Promise<void> {
    try {
      const q = query(
        this.notificationsCollection,
        where('userId', '==', userId),
        where('isRead', '==', false)
      );

      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);

      querySnapshot.docs.forEach(doc => {
        batch.update(doc.ref, {
          isRead: true,
          updatedAt: Timestamp.now()
        });
      });

      await batch.commit();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  // Delete a notification
  async deleteNotification(notificationId: string): Promise<void> {
    try {
      const notificationRef = doc(this.notificationsCollection, notificationId);
      await deleteDoc(notificationRef);
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }

  // Listen to real-time notifications for a user
  subscribeToUserNotifications(
    userId: string, 
    callback: (notifications: Notification[]) => void,
    limitCount: number = 20
  ): () => void {
    const q = query(
      this.notificationsCollection,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    return onSnapshot(q, (querySnapshot) => {
      const notifications = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as Notification[];

      callback(notifications);
    }, (error) => {
      console.error('Error in notifications subscription:', error);
    });
  }

  // Listen to real-time unread count for a user
  subscribeToUnreadCount(
    userId: string, 
    callback: (count: number) => void
  ): () => void {
    const q = query(
      this.notificationsCollection,
      where('userId', '==', userId),
      where('isRead', '==', false)
    );

    return onSnapshot(q, (querySnapshot) => {
      callback(querySnapshot.size);
    }, (error) => {
      console.error('Error in unread count subscription:', error);
    });
  }

  // Create mentorship request notification
  async createMentorshipRequestNotification(
    mentorId: string,
    studentId: string,
    studentName: string,
    mentorshipRequestId: string
  ): Promise<void> {
    await this.createNotification({
      userId: mentorId,
      type: 'mentorship_request',
      title: 'New Mentorship Request',
      message: `${studentName} has sent you a mentorship request`,
      data: {
        mentorshipRequestId,
        studentId,
        studentName,
        actionUrl: '/alumni/mentorships'
      }
    });
  }

  // Create mentorship accepted notification
  async createMentorshipAcceptedNotification(
    studentId: string,
    mentorId: string,
    mentorName: string,
    mentorshipRequestId: string
  ): Promise<void> {
    await this.createNotification({
      userId: studentId,
      type: 'mentorship_accepted',
      title: 'Mentorship Request Accepted',
      message: `${mentorName} has accepted your mentorship request`,
      data: {
        mentorshipRequestId,
        mentorId,
        mentorName,
        actionUrl: '/student/chats'
      }
    });
  }

  // Create mentorship rejected notification
  async createMentorshipRejectedNotification(
    studentId: string,
    mentorId: string,
    mentorName: string,
    mentorshipRequestId: string
  ): Promise<void> {
    await this.createNotification({
      userId: studentId,
      type: 'mentorship_rejected',
      title: 'Mentorship Request Declined',
      message: `${mentorName} has declined your mentorship request`,
      data: {
        mentorshipRequestId,
        mentorId,
        mentorName,
        actionUrl: '/student/mentorships'
      }
    });
  }

  // Create event registration notification
  async createEventRegistrationNotification(
    organizerId: string,
    studentId: string,
    studentName: string,
    eventId: string,
    eventTitle: string
  ): Promise<void> {
    await this.createNotification({
      userId: organizerId,
      type: 'event_registration',
      title: 'New Event Registration',
      message: `${studentName} has registered for your event: ${eventTitle}`,
      data: {
        eventId,
        eventTitle,
        studentId,
        studentName,
        actionUrl: '/alumni/events'
      }
    });
  }

  // Create message received notification
  async createMessageNotification(
    receiverId: string,
    senderId: string,
    senderName: string,
    chatId: string,
    messagePreview: string
  ): Promise<void> {
    await this.createNotification({
      userId: receiverId,
      type: 'message_received',
      title: 'New Message',
      message: `${senderName}: ${messagePreview}`,
      data: {
        chatId,
        senderId,
        senderName,
        actionUrl: '/student/chats' // This will be dynamic based on user role
      }
    });
  }

  // Create new user registration notification for admins
  async createNewUserRegistrationNotification(
    newUserId: string,
    newUserName: string,
    newUserEmail: string,
    newUserRole: string,
    newUserCollege: string,
    newUserBranch: string
  ): Promise<void> {
    // Get all admins from the same college to notify them
    try {
      // For now, we'll create a notification for all admins
      // In a real implementation, you'd query for admins by college
      await this.createNotification({
        userId: 'admin', // This should be replaced with actual admin IDs
        type: 'new_user_registration',
        title: 'New User Registration',
        message: `${newUserName} (${newUserRole}) has registered and needs verification`,
        data: {
          newUserId,
          newUserName,
          newUserEmail,
          newUserRole,
          newUserCollege,
          newUserBranch,
          actionUrl: '/admin/users'
        }
      });
    } catch (error) {
      console.error('Error creating new user registration notification:', error);
    }
  }

  // Create user verification notification
  async createUserVerificationNotification(
    userId: string,
    _userName: string,
    isApproved: boolean
  ): Promise<void> {
    const title = isApproved ? 'Account Verified' : 'Account Rejected';
    const message = isApproved 
      ? 'Your account has been verified by an admin. You can now access all features.'
      : 'Your account registration has been rejected. Please contact support for more information.';
    
    await this.createNotification({
      userId,
      type: isApproved ? 'user_verified' : 'user_rejected',
      title,
      message,
      data: {
        actionUrl: isApproved ? '/dashboard' : '/support'
      }
    });
  }

  // Notify all admins of a college about new user registration
  async notifyAdminsOfNewUser(
    newUserId: string,
    newUserName: string,
    newUserEmail: string,
    newUserRole: string,
    newUserCollege: string,
    newUserBranch: string,
    adminIds: string[]
  ): Promise<void> {
    const notificationPromises = adminIds.map(adminId =>
      this.createNotification({
        userId: adminId,
        type: 'new_user_registration',
        title: 'New User Registration',
        message: `${newUserName} (${newUserRole}) from ${newUserBranch} has registered and needs verification`,
        data: {
          newUserId,
          newUserName,
          newUserEmail,
          newUserRole,
          newUserCollege,
          newUserBranch,
          actionUrl: '/admin/users'
        }
      })
    );

    try {
      await Promise.all(notificationPromises);
    } catch (error) {
      console.error('Error notifying admins of new user:', error);
    }
  }

  // Get or create notification preferences for a user
  async getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
    try {
      const preferencesRef = doc(this.preferencesCollection, userId);
      const preferencesDoc = await getDoc(preferencesRef);

      if (preferencesDoc.exists()) {
        return {
          ...preferencesDoc.data(),
          createdAt: preferencesDoc.data().createdAt?.toDate() || new Date(),
          updatedAt: preferencesDoc.data().updatedAt?.toDate() || new Date()
        } as NotificationPreferences;
      } else {
        // Create default preferences
        const defaultPreferences: Omit<NotificationPreferences, 'createdAt' | 'updatedAt'> = {
          userId,
          emailNotifications: true,
          pushNotifications: true,
          mentorshipUpdates: true,
          eventReminders: true,
          jobAlerts: true,
          systemAnnouncements: true
        };

        await updateDoc(preferencesRef, {
          ...defaultPreferences,
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now()
        });

        return {
          ...defaultPreferences,
          createdAt: new Date(),
          updatedAt: new Date()
        };
      }
    } catch (error) {
      console.error('Error getting notification preferences:', error);
      throw error;
    }
  }

  // Update notification preferences
  async updateNotificationPreferences(
    userId: string, 
    preferences: Partial<Omit<NotificationPreferences, 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<void> {
    try {
      const preferencesRef = doc(this.preferencesCollection, userId);
      await updateDoc(preferencesRef, {
        ...preferences,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating notification preferences:', error);
      throw error;
    }
  }

  // Create job created notification for students in same college/branch
  async createJobCreatedNotification(
    jobId: string,
    jobTitle: string,
    employerId: string,
    employerName: string,
    college: string,
    branch: string
  ): Promise<void> {
    try {
      // Get all students from the same college and branch
      const studentsQuery = query(
        collection(db, 'users'),
        where('role', '==', 'student'),
        where('college', '==', college),
        where('branch', '==', branch)
      );
      
      const studentsSnapshot = await getDocs(studentsQuery);
      
      const notifications = studentsSnapshot.docs.map(studentDoc => {
        const studentId = studentDoc.id;
        // Don't notify the job creator if they're also a student
        if (studentId === employerId) return null;
        
        return this.createNotification({
          userId: studentId,
          type: 'job_created',
          title: 'New Job Posted',
          message: `${employerName} posted a new job: ${jobTitle}`,
          data: {
            jobId,
            jobTitle,
            employerId,
            employerName,
            actionUrl: '/student/jobs'
          }
        });
      }).filter(Boolean);

      await Promise.all(notifications);
    } catch (error) {
      console.error('Error creating job created notifications:', error);
    }
  }

  // Create job application notification for job poster
  async createJobApplicationNotification(
    employerId: string,
    applicantId: string,
    applicantName: string,
    jobId: string,
    jobTitle: string,
    applicationId: string
  ): Promise<void> {
    await this.createNotification({
      userId: employerId,
      type: 'job_application',
      title: 'New Job Application',
      message: `${applicantName} applied for your job: ${jobTitle}`,
      data: {
        jobId,
        jobTitle,
        applicationId,
        applicantId,
        applicantName,
        actionUrl: '/alumni/jobs'
      }
    });
  }

  // Create job accepted notification for applicant
  async createJobAcceptedNotification(
    applicantId: string,
    employerId: string,
    employerName: string,
    jobId: string,
    jobTitle: string,
    applicationId: string
  ): Promise<void> {
    await this.createNotification({
      userId: applicantId,
      type: 'job_accepted',
      title: 'Job Application Accepted',
      message: `Congratulations! ${employerName} accepted your application for ${jobTitle}`,
      data: {
        jobId,
        jobTitle,
        applicationId,
        employerId,
        employerName,
        actionUrl: '/student/applications'
      }
    });
  }

  // Create job rejected notification for applicant
  async createJobRejectedNotification(
    applicantId: string,
    employerId: string,
    employerName: string,
    jobId: string,
    jobTitle: string,
    applicationId: string
  ): Promise<void> {
    await this.createNotification({
      userId: applicantId,
      type: 'job_rejected',
      title: 'Job Application Update',
      message: `${employerName} has updated your application status for ${jobTitle}`,
      data: {
        jobId,
        jobTitle,
        applicationId,
        employerId,
        employerName,
        actionUrl: '/student/applications'
      }
    });
  }
}

export const notificationService = new NotificationService();
