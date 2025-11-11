import { 
  collection, 
  doc, 
  addDoc, 
  setDoc,
  updateDoc, 
  getDocs, 
  getDoc,
  query, 
  where, 
  orderBy, 
  limit,
  startAfter,
  onSnapshot,
  Timestamp,
  writeBatch,
  increment
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { cloudinaryService } from './cloudinaryService';
import { notificationService } from './notificationService';
import type { 
  Post, 
  Comment, 
  Like, 
  Report, 
  CreatePostData, 
  CreateCommentData, 
  CreateReportData,
  FeedFilters,
  PostStats,
  ModerationAction,
  MediaItem
} from '../types/social';

class SocialService {
  private postsCollection = collection(db, 'posts');
  private reportsCollection = collection(db, 'reports');

  // ============ POST OPERATIONS ============

  async createPost(postData: CreatePostData, authorData: {
    id: string;
    name: string;
    role: 'student' | 'alumni' | 'admin';
    college: string;
    branch: string;
    photoUrl?: string;
  }): Promise<string> {
    try {
      // Create post document first to get the ID
      const postRef = doc(this.postsCollection);
      const postId = postRef.id;
      
      // Upload media files first
      const mediaItems: MediaItem[] = [];
      for (let i = 0; i < postData.media.length; i++) {
        const file = postData.media[i];
        const mediaItem = await this.uploadMedia(postId, file, i);
        mediaItems.push(mediaItem);
      }

      const post = {
        authorId: authorData.id,
        authorRole: authorData.role,
        authorName: authorData.name,
        authorPhotoUrl: authorData.photoUrl || '',
        college: authorData.college,
        branch: authorData.branch,
        content: postData.content,
        media: mediaItems,
        visibility: postData.visibility,
        likeCount: 0,
        commentCount: 0,
        isActive: true,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      };

      await setDoc(postRef, post);
      return postId;
    } catch (error) {
      console.error('Error creating post:', error);
      throw error;
    }
  }

  async uploadMedia(postId: string, file: File, index: number): Promise<MediaItem> {
    try {
      const result = await cloudinaryService.uploadImage(file, `social-posts/${postId}`);

      return {
        id: `${postId}_${index}`,
        type: 'image',
        url: result.secure_url,
        storagePath: result.public_id,
        fileName: file.name,
        size: file.size
      };
    } catch (error) {
      console.error('Error uploading media:', error);
      throw error;
    }
  }

  async deleteMedia(mediaItem: MediaItem): Promise<void> {
    try {
      await cloudinaryService.deleteImage(mediaItem.storagePath);
    } catch (error) {
      console.error('Error deleting media:', error);
      // Don't throw - media might already be deleted
    }
  }

  async getFeed(filters: FeedFilters = {}, limitCount: number = 20, lastPostId?: string): Promise<Post[]> {
    try {
      let q = query(
        this.postsCollection,
        where('isActive', '==', true),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      // Apply filters
      if (filters.college) {
        q = query(q, where('college', '==', filters.college));
      }
      
      if (filters.visibility) {
        q = query(q, where('visibility', '==', filters.visibility));
      }
      
      if (filters.authorRole) {
        q = query(q, where('authorRole', '==', filters.authorRole));
      }

      // Pagination
      if (lastPostId) {
        const lastPostDoc = await getDoc(doc(this.postsCollection, lastPostId));
        if (lastPostDoc.exists()) {
          q = query(q, startAfter(lastPostDoc));
        }
      }

      const querySnapshot = await getDocs(q);
      const posts: Post[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate(),
          updatedAt: data.updatedAt.toDate()
        } as Post);
      });

      // Filter by search query if provided (client-side for now)
      if (filters.searchQuery) {
        const searchLower = filters.searchQuery.toLowerCase();
        return posts.filter(post => 
          post.content.toLowerCase().includes(searchLower) ||
          post.authorName.toLowerCase().includes(searchLower)
        );
      }

      return posts;
    } catch (error) {
      console.error('Error getting feed:', error);
      throw error;
    }
  }

  async getPostById(postId: string): Promise<Post | null> {
    try {
      const docSnap = await getDoc(doc(this.postsCollection, postId));
      
      if (!docSnap.exists()) {
        return null;
      }

      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate()
      } as Post;
    } catch (error) {
      console.error('Error getting post:', error);
      throw error;
    }
  }

  async updatePost(postId: string, updates: Partial<Pick<Post, 'content' | 'visibility'>>): Promise<void> {
    try {
      await updateDoc(doc(this.postsCollection, postId), {
        ...updates,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating post:', error);
      throw error;
    }
  }

  async deletePost(postId: string): Promise<void> {
    try {
      // Soft delete
      await updateDoc(doc(this.postsCollection, postId), {
        isActive: false,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error deleting post:', error);
      throw error;
    }
  }

  // ============ LIKE OPERATIONS ============

  async likePost(postId: string, userData: {
    id: string;
    name: string;
    role: 'student' | 'alumni' | 'admin';
  }): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Add like document
      const likeRef = doc(collection(db, `posts/${postId}/likes`), userData.id);
      batch.set(likeRef, {
        userId: userData.id,
        userName: userData.name,
        userRole: userData.role,
        createdAt: Timestamp.now()
      });

      // Increment like count
      const postRef = doc(this.postsCollection, postId);
      batch.update(postRef, {
        likeCount: increment(1)
      });

      await batch.commit();

      // Send notification to post author
      const post = await this.getPostById(postId);
      if (post && post.authorId !== userData.id) {
        await notificationService.createNotification({
          userId: post.authorId,
          type: 'post_liked',
          title: 'Post Liked',
          message: `${userData.name} liked your post`,
          data: {
            postId,
            likerId: userData.id,
            likerName: userData.name,
            actionUrl: `/social/post/${postId}`
          }
        });
      }
    } catch (error) {
      console.error('Error liking post:', error);
      throw error;
    }
  }

  async unlikePost(postId: string, userId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Remove like document
      const likeRef = doc(collection(db, `posts/${postId}/likes`), userId);
      batch.delete(likeRef);

      // Decrement like count
      const postRef = doc(this.postsCollection, postId);
      batch.update(postRef, {
        likeCount: increment(-1)
      });

      await batch.commit();
    } catch (error) {
      console.error('Error unliking post:', error);
      throw error;
    }
  }

  async getPostLikes(postId: string): Promise<Like[]> {
    try {
      const likesCollection = collection(db, `posts/${postId}/likes`);
      const querySnapshot = await getDocs(query(likesCollection, orderBy('createdAt', 'desc')));
      
      const likes: Like[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        likes.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate()
        } as Like);
      });

      return likes;
    } catch (error) {
      console.error('Error getting post likes:', error);
      throw error;
    }
  }

  async checkUserLikedPost(postId: string, userId: string): Promise<boolean> {
    try {
      const likeDoc = await getDoc(doc(collection(db, `posts/${postId}/likes`), userId));
      return likeDoc.exists();
    } catch (error) {
      console.error('Error checking user like:', error);
      return false;
    }
  }

  // ============ COMMENT OPERATIONS ============

  async addComment(commentData: CreateCommentData, userData: {
    id: string;
    name: string;
    role: 'student' | 'alumni' | 'admin';
    photoUrl?: string;
  }): Promise<string> {
    try {
      const batch = writeBatch(db);
      
      // Add comment document
      const commentsCollection = collection(db, `posts/${commentData.postId}/comments`);
      const commentRef = doc(commentsCollection);
      
      batch.set(commentRef, {
        postId: commentData.postId,
        userId: userData.id,
        userName: userData.name,
        userRole: userData.role,
        userPhotoUrl: userData.photoUrl || '',
        content: commentData.content,
        isActive: true,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      });

      // Increment comment count
      const postRef = doc(this.postsCollection, commentData.postId);
      batch.update(postRef, {
        commentCount: increment(1)
      });

      await batch.commit();

      // Send notification to post author
      const post = await this.getPostById(commentData.postId);
      if (post && post.authorId !== userData.id) {
        await notificationService.createNotification({
          userId: post.authorId,
          type: 'post_commented',
          title: 'New Comment',
          message: `${userData.name} commented on your post`,
          data: {
            postId: commentData.postId,
            commentId: commentRef.id,
            commenterId: userData.id,
            commenterName: userData.name,
            actionUrl: `/social/post/${commentData.postId}`
          }
        });
      }

      return commentRef.id;
    } catch (error) {
      console.error('Error adding comment:', error);
      throw error;
    }
  }

  async getPostComments(postId: string, limitCount: number = 50): Promise<Comment[]> {
    try {
      const commentsCollection = collection(db, `posts/${postId}/comments`);
      const q = query(
        commentsCollection,
        where('isActive', '==', true),
        orderBy('createdAt', 'asc'),
        limit(limitCount)
      );

      const querySnapshot = await getDocs(q);
      const comments: Comment[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        comments.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate(),
          updatedAt: data.updatedAt.toDate()
        } as Comment);
      });

      return comments;
    } catch (error) {
      console.error('Error getting comments:', error);
      throw error;
    }
  }

  async deleteComment(postId: string, commentId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Soft delete comment
      const commentRef = doc(collection(db, `posts/${postId}/comments`), commentId);
      batch.update(commentRef, {
        isActive: false,
        updatedAt: Timestamp.now()
      });

      // Decrement comment count
      const postRef = doc(this.postsCollection, postId);
      batch.update(postRef, {
        commentCount: increment(-1)
      });

      await batch.commit();
    } catch (error) {
      console.error('Error deleting comment:', error);
      throw error;
    }
  }

  // ============ REPORT OPERATIONS ============

  async reportContent(reportData: CreateReportData, reporterData: {
    id: string;
    name: string;
  }): Promise<string> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const report: any = {
        targetType: reportData.targetType,
        targetId: reportData.targetId,
        reporterId: reporterData.id,
        reporterName: reporterData.name,
        reason: reportData.reason,
        description: reportData.description || '',
        status: 'open' as const,
        createdAt: Timestamp.now()
      };

      // Only include parentPostId if it's defined (for comments)
      if (reportData.parentPostId) {
        report.parentPostId = reportData.parentPostId;
      }

      const docRef = await addDoc(this.reportsCollection, report);

      // Notify admins about new report
      await this.notifyAdminsAboutReport(docRef.id, reportData, reporterData);

      return docRef.id;
    } catch (error) {
      console.error('Error creating report:', error);
      throw error;
    }
  }

  private async notifyAdminsAboutReport(reportId: string, reportData: CreateReportData, reporterData: { id: string; name: string; }): Promise<void> {
    try {
      // Get all admins (you'll need to implement this based on your user structure)
      const adminsQuery = query(
        collection(db, 'users'),
        where('role', '==', 'admin')
      );
      
      const adminSnapshot = await getDocs(adminsQuery);
      
      const notifications = adminSnapshot.docs.map(adminDoc => {
        return notificationService.createNotification({
          userId: adminDoc.id,
          type: 'content_reported',
          title: 'Content Reported',
          message: `${reporterData.name} reported a ${reportData.targetType}`,
          data: {
            reportId,
            reporterId: reporterData.id,
            reporterName: reporterData.name,
            targetType: reportData.targetType,
            targetId: reportData.targetId,
            reason: reportData.reason,
            actionUrl: `/admin/moderation`
          }
        });
      });

      await Promise.all(notifications);
    } catch (error) {
      console.error('Error notifying admins about report:', error);
    }
  }

  async getReports(status?: string, limitCount: number = 50): Promise<Report[]> {
    try {
      let q = query(
        this.reportsCollection,
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );

      if (status) {
        q = query(q, where('status', '==', status));
      }

      const querySnapshot = await getDocs(q);
      const reports: Report[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        reports.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate(),
          resolvedAt: data.resolvedAt?.toDate()
        } as Report);
      });

      return reports;
    } catch (error) {
      console.error('Error getting reports:', error);
      throw error;
    }
  }

  async resolveReport(reportId: string, action: ModerationAction, adminId: string): Promise<void> {
    try {
      const batch = writeBatch(db);
      
      // Update report status
      const reportRef = doc(this.reportsCollection, reportId);
      batch.update(reportRef, {
        status: 'resolved',
        resolvedAt: Timestamp.now(),
        resolvedByAdminId: adminId,
        adminNotes: action.adminNotes || ''
      });

      // Get report details to perform action
      const reportDoc = await getDoc(reportRef);
      if (!reportDoc.exists()) {
        throw new Error('Report not found');
      }

      const reportData = reportDoc.data() as Report;

      // Perform moderation action
      if (action.type === 'hide' || action.type === 'delete') {
        if (reportData.targetType === 'post') {
          const postRef = doc(this.postsCollection, reportData.targetId);
          batch.update(postRef, { isActive: false });
        } else if (reportData.targetType === 'comment' && reportData.parentPostId) {
          const commentRef = doc(collection(db, `posts/${reportData.parentPostId}/comments`), reportData.targetId);
          batch.update(commentRef, { isActive: false });
        }
      }

      await batch.commit();
    } catch (error) {
      console.error('Error resolving report:', error);
      throw error;
    }
  }

  // ============ STATISTICS ============

  async getPostStats(userId?: string): Promise<PostStats> {
    try {
      let postsQuery = query(this.postsCollection, where('isActive', '==', true));
      
      if (userId) {
        postsQuery = query(postsQuery, where('authorId', '==', userId));
      }

      const postsSnapshot = await getDocs(postsQuery);
      
      let totalPosts = 0;
      let totalLikes = 0;
      let totalComments = 0;
      let postsThisMonth = 0;

      const currentMonth = new Date();
      currentMonth.setDate(1);
      currentMonth.setHours(0, 0, 0, 0);

      postsSnapshot.forEach((doc) => {
        const data = doc.data();
        totalPosts++;
        totalLikes += data.likeCount || 0;
        totalComments += data.commentCount || 0;

        const postDate = data.createdAt.toDate();
        if (postDate >= currentMonth) {
          postsThisMonth++;
        }
      });

      return {
        totalPosts,
        totalLikes,
        totalComments,
        postsThisMonth
      };
    } catch (error) {
      console.error('Error getting post stats:', error);
      throw error;
    }
  }

  // ============ REAL-TIME LISTENERS ============

  subscribeToPosts(
    filters: FeedFilters,
    callback: (posts: Post[]) => void,
    limitCount: number = 20
  ): () => void {
    let q = query(
      this.postsCollection,
      where('isActive', '==', true),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    if (filters.college) {
      q = query(q, where('college', '==', filters.college));
    }

    return onSnapshot(q, (snapshot) => {
      const posts: Post[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        posts.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate(),
          updatedAt: data.updatedAt.toDate()
        } as Post);
      });

      callback(posts);
    });
  }

  subscribeToComments(
    postId: string,
    callback: (comments: Comment[]) => void
  ): () => void {
    const commentsCollection = collection(db, `posts/${postId}/comments`);
    const q = query(
      commentsCollection,
      where('isActive', '==', true),
      orderBy('createdAt', 'asc')
    );

    return onSnapshot(q, (snapshot) => {
      const comments: Comment[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        comments.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate(),
          updatedAt: data.updatedAt.toDate()
        } as Comment);
      });

      callback(comments);
    });
  }

  // Subscribe to individual post updates (for real-time like/comment counts)
  subscribeToPost(
    postId: string,
    callback: (post: Post | null) => void
  ): () => void {
    const postRef = doc(this.postsCollection, postId);

    return onSnapshot(postRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const post: Post = {
          id: snapshot.id,
          ...data,
          createdAt: data.createdAt.toDate(),
          updatedAt: data.updatedAt.toDate()
        } as Post;
        callback(post);
      } else {
        callback(null);
      }
    }, (error) => {
      console.error('Error in post subscription:', error);
      callback(null);
    });
  }
}

export const socialService = new SocialService();
