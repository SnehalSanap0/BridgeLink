import React, { useState, useEffect } from 'react';
import { Users, RefreshCw, Plus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { socialService } from '../../services/socialService';
import { CreatePost, PostCard } from '../../components/social';
import { studentSidebarItems } from '../../constants/sidebarItems';
import {
  DashboardLayout,
  DashboardSidebar,
  DashboardHeader,
  DashboardMainContent,
  DashboardContent,
} from '../../components/layout';
import type { Post, FeedFilters } from '../../types/social';

const StudentSocialPage: React.FC = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Stats removed for now
  const [filters] = useState<FeedFilters>({
    college: user?.college,
    visibility: 'college'
  });
  // Filters removed for now
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [activeTab, setActiveTab] = useState<'feed' | 'my-posts'>('feed');
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const sidebarItems = studentSidebarItems.map(item => 
    item.href === '/student/social' ? { ...item, isActive: true } : item
  );

  useEffect(() => {
    if (user) {
      loadFeed();
      loadMyPosts();
      loadStats();
    }
  }, [user, filters]);

  const loadFeed = async () => {
    if (!user) return;
    
    try {
      const feedData = await socialService.getFeed(filters, 20);
      setPosts(feedData);
    } catch (error) {
      console.error('Error loading feed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMyPosts = async () => {
    if (!user) return;
    
    try {
      // Load all posts without filters to get user's posts from all colleges
      const globalFilters = { visibility: 'global' as const };
      const allPosts = await socialService.getFeed(globalFilters, 100);
      const myPostsData = allPosts.filter(post => post.authorId === user.uid);
      setMyPosts(myPostsData);
    } catch (error) {
      console.error('Error loading my posts:', error);
    }
  };

  const loadStats = async () => {
    try {
      await socialService.getPostStats();
      // Stats functionality removed for now
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadFeed();
    await loadStats();
    setIsRefreshing(false);
  };

  const handlePostCreated = () => {
    loadFeed();
    loadMyPosts();
    loadStats();
    setShowCreatePost(false); // Close the create post form after successful creation
  };

  const handlePostUpdated = () => {
    loadFeed();
    loadMyPosts();
    loadStats();
  };

  const handlePostDeleted = () => {
    loadFeed();
    loadMyPosts();
    loadStats();
  };

  // toggleVisibilityFilter removed for now

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-gray-400">Please log in to view the social feed</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <DashboardSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        items={sidebarItems}
      />
      <DashboardMainContent>
        <DashboardHeader
          title="Social Feed"
          subtitle="Connect with your college community and alumni network"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-4 mb-6">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            
            <button
              onClick={() => setActiveTab(activeTab === 'my-posts' ? 'feed' : 'my-posts')}
              className="flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Users size={16} />
              <span>{activeTab === 'my-posts' ? 'Community Feed' : 'My Posts'}</span>
            </button>
            
            <button
              onClick={() => setShowCreatePost(!showCreatePost)}
              className="flex items-center space-x-2 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Plus size={16} />
              <span>Create Post</span>
            </button>
          </div>


          {/* Filters */}
          {/* Filters section removed for now
            <div className="mt-6 bg-gray-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={toggleVisibilityFilter}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    filters.visibility === 'college'
                      ? 'bg-gray-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {filters.visibility === 'college' ? (
                    <>
                      <School size={16} />
                      <span>My College ({user?.college || 'Unknown'})</span>
                    </>
                  ) : (
                    <>
                      <Globe size={16} />
                      <span>All Colleges</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Create Post */}
          {showCreatePost && (
            <CreatePost onPostCreated={handlePostCreated} />
          )}

        {/* Posts Feed */}
        <div className="space-y-6">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-500"></div>
            </div>
          ) : (
            <>
              {activeTab === 'feed' && (
                posts.length > 0 ? (
                  posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onPostUpdated={handlePostUpdated}
                      onPostDeleted={handlePostDeleted}
                    />
                  ))
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="text-gray-400" size={24} />
                    </div>
                    <h3 className="text-white text-lg font-medium mb-2">No posts yet</h3>
                    <p className="text-gray-400 mb-4">
                      Be the first to share something with the community!
                    </p>
                  </div>
                )
              )}

              {activeTab === 'my-posts' && (
                myPosts.length > 0 ? (
                  myPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onPostUpdated={handlePostUpdated}
                      onPostDeleted={handlePostDeleted}
                    />
                  ))
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="text-gray-400" size={24} />
                    </div>
                    <h3 className="text-white text-lg font-medium mb-2">No posts yet</h3>
                    <p className="text-gray-400 mb-4">
                      You haven't created any posts yet. Share your thoughts with the community!
                    </p>
                  </div>
                )
              )}
            </>
          )}
        </div>

        {/* Load More */}
        {posts.length >= 20 && (
          <div className="text-center mt-8">
            <button className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-2 rounded-lg transition-colors">
              Load More Posts
            </button>
          </div>
        )}
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default StudentSocialPage;
