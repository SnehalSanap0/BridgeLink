export interface Post {
  id: string;
  authorId: string;
  authorRole: 'student' | 'alumni' | 'admin';
  authorName: string;
  authorPhotoUrl?: string;
  college: string;
  branch: string;
  content: string;
  media: MediaItem[];
  visibility: PostVisibility;
  likeCount: number;
  commentCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MediaItem {
  id: string;
  type: 'image';
  url: string;
  storagePath: string;
  fileName: string;
  size: number; // in bytes
}

export type PostVisibility = 'college' | 'global';

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userRole: 'student' | 'alumni' | 'admin';
  userPhotoUrl?: string;
  content: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Like {
  id: string; // userId
  userId: string;
  userName: string;
  userRole: 'student' | 'alumni' | 'admin';
  createdAt: Date;
}

export interface Report {
  id: string;
  targetType: 'post' | 'comment';
  targetId: string;
  parentPostId?: string; // For comment reports
  reporterId: string;
  reporterName: string;
  reason: ReportReason;
  description?: string;
  status: ReportStatus;
  createdAt: Date;
  resolvedAt?: Date;
  resolvedByAdminId?: string;
  adminNotes?: string;
}

export type ReportReason = 
  | 'inappropriate_content'
  | 'spam'
  | 'harassment'
  | 'false_information'
  | 'copyright_violation'
  | 'other';

export type ReportStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';

export interface CreatePostData {
  content: string;
  media: File[];
  visibility: PostVisibility;
}

export interface CreateCommentData {
  postId: string;
  content: string;
}

export interface CreateReportData {
  targetType: 'post' | 'comment';
  targetId: string;
  parentPostId?: string;
  reason: ReportReason;
  description?: string;
}

export interface FeedFilters {
  college?: string;
  visibility?: PostVisibility;
  authorRole?: 'student' | 'alumni';
  searchQuery?: string;
}

export interface PostStats {
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  postsThisMonth: number;
}

export interface ModerationAction {
  type: 'hide' | 'restore' | 'delete' | 'warn_user';
  reason?: string;
  adminNotes?: string;
}
