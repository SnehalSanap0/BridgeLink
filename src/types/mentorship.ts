export interface MentorshipRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentCollege: string;
  studentBranch: string;
  studentBatchYear: number;
  alumniId: string;
  alumniName: string;
  alumniEmail: string;
  alumniCollege: string;
  alumniBranch: string;
  alumniBatchYear: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
  respondedAt?: Date;
}

export interface Mentorship {
  id: string;
  studentId: string;
  alumniId: string;
  requestId: string;
  chatId: string;
  isActive: boolean;
  createdAt: Date;
  lastMessageAt?: Date;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderRole: 'student' | 'alumni';
  message: string;
  timestamp: Date;
  isRead: boolean;
}

export interface Chat {
  id: string;
  mentorshipId: string;
  studentId: string;
  alumniId: string;
  studentName: string;
  alumniName: string;
  lastMessage?: string;
  lastMessageAt?: Date;
  unreadCount: {
    student: number;
    alumni: number;
  };
  createdAt: Date;
}

export interface MentorshipFilters {
  status?: 'pending' | 'accepted' | 'rejected';
  college?: string;
  branch?: string;
  searchQuery?: string;
}

export interface CreateMentorshipRequestData {
  alumniId: string;
  message: string;
}

export interface MentorshipStats {
  totalRequests: number;
  pendingRequests: number;
  acceptedRequests: number;
  rejectedRequests: number;
  activeMentorships: number;
}

export interface MentorMatch {
  mentorId: string;
  mentorName: string;
  similarity: number;
  college?: string;
  branch?: string;
  location?: string;
  skills?: string[];
  field_of_interest?: string;
}
