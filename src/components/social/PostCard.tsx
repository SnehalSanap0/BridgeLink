import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  MessageCircle, 
  Flag, 
  MoreHorizontal, 
  Globe, 
  School,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { socialService } from '../../services/socialService';
import CommentList from './CommentList';
import ReportModal from './ReportModal';
import type { Post } from '../../types/social';

interface PostCardProps {
  post: Post;
  onPostUpdated?: () => void;
  onPostDeleted?: () => void;
  showActions?: boolean;
}

const PostCard: React.FC<PostCardProps> = ({ 
  post, 
  onPostUpdated, 
  onPostDeleted,
  showActions = true 
}) => {
  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [commentCount, setCommentCount] = useState(post.commentCount);
  const [showComments, setShowComments] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Subscribe to real-time post updates for like and comment counts
  useEffect(() => {
    const unsubscribe = socialService.subscribeToPost(post.id, (updatedPost) => {
      if (updatedPost) {
        setLikeCount(updatedPost.likeCount);
        setCommentCount(updatedPost.commentCount);
      }
    });

    return () => unsubscribe();
  }, [post.id]);

  useEffect(() => {
    const checkUserLiked = async () => {
      if (!user) return;
      try {
        const liked = await socialService.checkUserLikedPost(post.id, user.uid);
        setIsLiked(liked);
      } catch (error) {
        console.error('Error checking like status:', error);
      }
    };

    if (user) {
      checkUserLiked();
    }
  }, [user, post.id]);

  const handleLike = async () => {
    if (!user || isLoading) return;
    
    setIsLoading(true);
    try {
      if (isLiked) {
        await socialService.unlikePost(post.id, user.uid);
        setIsLiked(false);
        // Don't update likeCount locally - real-time listener will handle it
      } else {
        await socialService.likePost(post.id, {
          id: user.uid,
          name: `${user.firstName} ${user.lastName}`,
          role: user.role
        });
        setIsLiked(true);
        // Don't update likeCount locally - real-time listener will handle it
      }
    } catch (error) {
      console.error('Error toggling like:', error);
      // Revert isLiked state on error since we're not updating counts locally
      setIsLiked(!isLiked);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!user || post.authorId !== user.uid) return;
    
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await socialService.deletePost(post.id);
        onPostDeleted?.();
      } catch (error) {
        console.error('Error deleting post:', error);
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

  const nextImage = () => {
    setCurrentImageIndex((prev) => 
      prev === post.media.length - 1 ? 0 : prev + 1
    );
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => 
      prev === 0 ? post.media.length - 1 : prev - 1
    );
  };

  const isOwner = user?.uid === post.authorId;
  const canModerate = user?.role === 'admin';

  return (
    <div className="rounded-lg p-6 mb-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center">
          <div className="w-12 h-12 bg-gray-600 rounded-full flex items-center justify-center text-white font-semibold">
            {post.authorName.split(' ').map(n => n[0]).join('').toUpperCase()}
          </div>
          <div className="ml-3">
            <div className="flex items-center space-x-2">
              <h3 className="text-white font-semibold">{post.authorName}</h3>
              <span className="text-gray-400 text-sm">
                {post.authorRole === 'student' ? 'Student' : 'Alumni'}
              </span>
              <span className="text-gray-500">•</span>
              <span className="text-gray-400 text-sm">{post.branch}</span>
            </div>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-gray-400 text-sm">
                {formatTimeAgo(post.createdAt)}
              </span>
              <span className="text-gray-500">•</span>
              <div className="flex items-center space-x-1">
                {post.visibility === 'global' ? (
                  <Globe size={12} className="text-gray-400" />
                ) : (
                  <School size={12} className="text-gray-400" />
                )}
                <span className="text-gray-400 text-sm">
                  {post.visibility === 'global' ? 'Public' : post.college}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Menu */}
        {showActions && (isOwner || canModerate) && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="text-gray-400 hover:text-white transition-colors p-1"
            >
              <MoreHorizontal size={20} />
            </button>
            
            {showMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-gray-700 rounded-lg shadow-lg z-10">
                {isOwner && (
                  <>
                    <button className="w-full text-left px-4 py-2 text-gray-300 hover:bg-gray-600 flex items-center space-x-2">
                      <Edit size={16} />
                      <span>Edit Post</span>
                    </button>
                    <button 
                      onClick={handleDelete}
                      className="w-full text-left px-4 py-2 text-red-400 hover:bg-gray-600 flex items-center space-x-2"
                    >
                      <Trash2 size={16} />
                      <span>Delete Post</span>
                    </button>
                  </>
                )}
                {canModerate && !isOwner && (
                  <button className="w-full text-left px-4 py-2 text-yellow-400 hover:bg-gray-600 flex items-center space-x-2">
                    <Flag size={16} />
                    <span>Moderate Post</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="mb-4">
        <p className="text-white whitespace-pre-wrap">{post.content}</p>
      </div>

      {/* Media */}
      {post.media.length > 0 && (
        <div className="mb-4 relative">
          <div className="relative rounded-lg overflow-hidden border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
            <img
              src={post.media[currentImageIndex].url}
              alt={`Post media ${currentImageIndex + 1}`}
              className="w-full max-h-96 object-contain"
            />
            
            {post.media.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black/50 text-white rounded-full p-2 hover:bg-black/70 transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black/50 text-white rounded-full p-2 hover:bg-black/70 transition-colors"
                >
                  <ChevronRight size={20} />
                </button>
                
                {/* Image indicators */}
                <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
                  {post.media.map((_, index) => (
                    <div
                      key={index}
                      className={`w-2 h-2 rounded-full ${
                        index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Actions */}
      {showActions && (
        <div className="border-t border-gray-700 pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              {/* Like Button */}
              <button
                onClick={handleLike}
                disabled={!user || isLoading}
                className={`flex items-center space-x-2 transition-colors ${
                  isLiked 
                    ? 'text-red-500 hover:text-red-400' 
                    : 'text-gray-400 hover:text-red-500'
                }`}
              >
                <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
                <span>{likeCount}</span>
              </button>

              {/* Comment Button */}
              <button
                onClick={() => setShowComments(!showComments)}
                className="flex items-center space-x-2 text-gray-400 hover:text-blue-400 transition-colors"
              >
                <MessageCircle size={20} />
                <span>{commentCount}</span>
              </button>
            </div>

            {/* Report Button */}
            {user && !isOwner && (
              <button
                onClick={() => setShowReportModal(true)}
                className="text-gray-400 hover:text-yellow-400 transition-colors"
              >
                <Flag size={20} />
              </button>
            )}
          </div>

          {/* Comments Section */}
          {showComments && (
            <div className="mt-4 border-t border-gray-700 pt-4">
              <CommentList 
                postId={post.id} 
                onCommentAdded={onPostUpdated}
              />
            </div>
          )}
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <ReportModal
          targetType="post"
          targetId={post.id}
          onClose={() => setShowReportModal(false)}
          onReported={() => {
            setShowReportModal(false);
            // Could show a success message
          }}
        />
      )}
    </div>
  );
};

export default PostCard;
