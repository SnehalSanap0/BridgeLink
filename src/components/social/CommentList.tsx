import React, { useState, useEffect } from 'react';
import { Send, Trash2, Flag, MoreHorizontal } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { socialService } from '../../services/socialService';
import ReportModal from './ReportModal';
import type { Comment } from '../../types/social';

interface CommentListProps {
  postId: string;
  onCommentAdded?: () => void;
}

const CommentList: React.FC<CommentListProps> = ({ postId, onCommentAdded }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReportModal, setShowReportModal] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState<string | null>(null);

  useEffect(() => {
    loadComments();
    
    // Subscribe to real-time comments
    const unsubscribe = socialService.subscribeToComments(postId, (updatedComments) => {
      setComments(updatedComments);
    });

    return unsubscribe;
  }, [postId]);

  const loadComments = async () => {
    setIsLoading(true);
    try {
      const commentsData = await socialService.getPostComments(postId);
      setComments(commentsData);
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newComment.trim() || !user || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await socialService.addComment(
        {
          postId,
          content: newComment.trim()
        },
        {
          id: user.uid,
          name: `${user.firstName} ${user.lastName}`,
          role: user.role,
          photoUrl: undefined
        }
      );

      setNewComment('');
      onCommentAdded?.();
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;
    
    if (window.confirm('Are you sure you want to delete this comment?')) {
      try {
        await socialService.deleteComment(postId, commentId);
        onCommentAdded?.(); // Refresh post data
      } catch (error) {
        console.error('Error deleting comment:', error);
      }
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Comment Input */}
      {user && (
        <form onSubmit={handleSubmitComment} className="flex space-x-3">
          <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
            {user.firstName[0]?.toUpperCase()}
          </div>
          <div className="flex-1 flex space-x-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 text-white rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-700"
              style={{ backgroundColor: 'rgb(30, 30, 32)' }}
              maxLength={500}
            />
            <button
              type="submit"
              disabled={!newComment.trim() || isSubmitting}
              className="bg-gray-600 hover:bg-gray-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white rounded-full p-2 transition-colors"
            >
              <Send size={16} />
            </button>
          </div>
        </form>
      )}

      {/* Comments List */}
      <div className="space-y-3">
        {comments.map((comment) => {
          const isOwner = user?.uid === comment.userId;
          const canModerate = user?.role === 'admin';
          
          return (
            <div key={comment.id} className="flex space-x-3">
              <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                {comment.userName.split(' ').map(n => n[0]).join('').toUpperCase()}
              </div>
              
              <div className="flex-1">
                <div className="rounded-lg px-3 py-2 border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-white font-medium text-sm">
                        {comment.userName}
                      </span>
                      <span className="text-gray-400 text-xs">
                        {comment.userRole === 'student' ? 'Student' : 'Alumni'}
                      </span>
                    </div>
                    
                    {(isOwner || canModerate) && (
                      <div className="relative">
                        <button
                          onClick={() => setShowMenu(showMenu === comment.id ? null : comment.id)}
                          className="text-gray-400 hover:text-white transition-colors p-1"
                        >
                          <MoreHorizontal size={14} />
                        </button>
                        
                        {showMenu === comment.id && (
                          <div className="absolute right-0 mt-1 w-36 rounded-lg shadow-lg z-10 border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
                            {isOwner && (
                              <button 
                                onClick={() => {
                                  handleDeleteComment(comment.id);
                                  setShowMenu(null);
                                }}
                                className="w-full text-left px-3 py-2 text-red-400 hover:bg-gray-500 flex items-center space-x-2 text-sm"
                              >
                                <Trash2 size={12} />
                                <span>Delete</span>
                              </button>
                            )}
                            {canModerate && !isOwner && (
                              <button className="w-full text-left px-3 py-2 text-yellow-400 hover:bg-gray-500 flex items-center space-x-2 text-sm">
                                <Flag size={12} />
                                <span>Moderate</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <p className="text-white text-sm mt-1">{comment.content}</p>
                </div>
                
                <div className="flex items-center space-x-4 mt-1 ml-3">
                  <span className="text-gray-400 text-xs">
                    {formatTimeAgo(comment.createdAt)}
                  </span>
                  
                  {user && !isOwner && (
                    <button
                      onClick={() => setShowReportModal(comment.id)}
                      className="text-gray-400 hover:text-yellow-400 transition-colors text-xs"
                    >
                      Report
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        
        {comments.length === 0 && (
          <p className="text-gray-400 text-center py-4">
            No comments yet. Be the first to comment!
          </p>
        )}
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <ReportModal
          targetType="comment"
          targetId={showReportModal}
          parentPostId={postId}
          onClose={() => setShowReportModal(null)}
          onReported={() => {
            setShowReportModal(null);
            // Could show a success message
          }}
        />
      )}
    </div>
  );
};

export default CommentList;
