export interface Notification {
  id: string;
  userId: string; // The user who will receive this notification
  type: NotificationType;
  title: string;
  message: string;
  data?: NotificationData; // Additional data specific to notification type
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type NotificationType = 
  | 'mentorship_request'
  | 'mentorship_accepted'
  | 'mentorship_rejected'
  | 'event_registration'
  | 'event_reminder'
  | 'job_application'
  | 'job_created'
  | 'job_accepted'
  | 'job_rejected'
  | 'system_announcement'
  | 'profile_view'
  | 'message_received'
  | 'new_user_registration'
  | 'user_verified'
  | 'user_rejected'
  | 'post_liked'
  | 'post_commented'
  | 'content_reported';

export interface NotificationData {
  // For mentorship notifications
  mentorshipRequestId?: string;
  mentorId?: string;
  studentId?: string;
  mentorName?: string;
  studentName?: string;
  
  // For event notifications
  eventId?: string;
  eventTitle?: string;
  eventDate?: string;
  
  // For job notifications
  jobId?: string;
  jobTitle?: string;
  companyName?: string;
  applicationId?: string;
  applicantId?: string;
  applicantName?: string;
  employerId?: string;
  employerName?: string;
  
  // For message notifications
  chatId?: string;
  senderId?: string;
  senderName?: string;
  
  // For social notifications
  postId?: string;
  commentId?: string;
  likerId?: string;
  likerName?: string;
  commenterId?: string;
  commenterName?: string;
  reportId?: string;
  reporterId?: string;
  reporterName?: string;
  targetType?: string;
  targetId?: string;
  reason?: string;
  
  // For user registration/verification notifications
  newUserId?: string;
  newUserName?: string;
  newUserEmail?: string;
  newUserRole?: string;
  newUserCollege?: string;
  newUserBranch?: string;
  
  // Generic data
  actionUrl?: string; // URL to navigate when notification is clicked
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export interface NotificationPreferences {
  userId: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  mentorshipUpdates: boolean;
  eventReminders: boolean;
  jobAlerts: boolean;
  systemAnnouncements: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateNotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: NotificationData;
}
