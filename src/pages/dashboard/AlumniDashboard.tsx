import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Users, MessageCircle, BookOpen, Briefcase, UserPlus, Video, Trophy, TrendingUp } from 'lucide-react';
import { alumniSidebarItems } from '../../constants/sidebarItems';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';
import { useNavigate } from 'react-router-dom';
import { addMeetingToHistory, generateRoomId, saveLatestRoom } from '../../services/meetingStorage';
import { 
  getAlumniDashboardStats, 
  getAlumniRecentActivities, 
  getPendingMentorshipRequests,
  type DashboardStats,
  type RecentActivity,
  type MentorshipRequest
} from '../../services/dashboardService';


const AlumniDashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [pendingRequests, setPendingRequests] = useState<MentorshipRequest[]>([]);
  const navigate = useNavigate();

  const sidebarItems = alumniSidebarItems.map(item => 
    item.href === '/alumni/dashboard' ? { ...item, isActive: true } : item
  );

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.uid) return;
      
      setLoading(true);
      try {
        // Fetch all dashboard data in parallel
        const [dashboardStats, activities, requests] = await Promise.all([
          getAlumniDashboardStats(user.uid),
          getAlumniRecentActivities(user.uid),
          getPendingMentorshipRequests(user.uid)
        ]);

        setStats(dashboardStats);
        setRecentActivities(activities);
        setPendingRequests(requests);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user?.uid]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (isProfileOpen && !target.closest('.profile-dropdown')) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileOpen]);

  if (loading) {
    return <LoadingSpinner />;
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
          title="Alumni Dashboard"
          subtitle={`Welcome back, ${user?.firstName || 'Alumni'}`}
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center mb-4">
                <Users className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Mentor Students</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">Guide and support current students in their journey</p>
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                Find Students
              </button>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center mb-4">
                <BookOpen className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Share Experience</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">Share your career insights and professional journey</p>
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                Create Post
              </button>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center mb-4">
                <Briefcase className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Job Opportunities</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">Post job openings and help students find opportunities</p>
              <a href="/alumni/jobs" className="block w-full">
                <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                  Post Job
                </button>
              </a>
            </div>

            {/* Create Meeting */}
            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center mb-4">
                <Video className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Create Meeting</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">Generate a unique Jitsi meeting and share the code</p>
              <button
                onClick={() => {
                  const roomId = generateRoomId('meet');
                  saveLatestRoom(roomId);
                  addMeetingToHistory({ roomId, createdAt: Date.now(), createdBy: user?.email || user?.uid });
                  navigate(`/meet/${roomId}`);
                }}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600"
              >
                Start
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <Users className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Students Mentored</p>
                  <p className="text-2xl font-bold text-white">{stats?.acceptedMentorships || 0}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <MessageCircle className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Total Requests</p>
                  <p className="text-2xl font-bold text-white">{stats?.mentorshipRequests || 0}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <Trophy className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Recognition Points</p>
                  <p className="text-2xl font-bold text-white">{stats?.totalPoints || 0}</p>
                  {stats?.rank && stats.rank > 0 && (
                    <p className="text-xs text-gray-400">Rank #{stats.rank}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <UserPlus className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Pending Requests</p>
                  <p className="text-2xl font-bold text-white">{stats?.pendingRequests || 0}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity & Mentorship Requests */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Activity */}
            <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="p-6 border-b border-gray-800">
                <h3 className="text-xl font-semibold text-white">Recent Activity</h3>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {recentActivities.length > 0 ? (
                    recentActivities.map((activity) => (
                      <div key={activity.id} className="flex items-center space-x-4">
                        <div className={`w-2 h-2 rounded-full ${
                          activity.type === 'mentorship_accepted' ? 'bg-green-400' :
                          activity.type === 'mentorship_request' ? 'bg-blue-400' :
                          activity.type === 'post_created' ? 'bg-purple-400' :
                          activity.type === 'event_created' ? 'bg-orange-400' :
                          'bg-gray-400'
                        }`}></div>
                        <div className="flex-1">
                          <p className="text-white text-sm">{activity.title}</p>
                          <p className="text-gray-400 text-xs">{activity.description}</p>
                          <p className="text-gray-500 text-xs">
                            {new Date(activity.timestamp).toLocaleDateString()} at {new Date(activity.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <TrendingUp className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-400 text-sm">No recent activity</p>
                      <p className="text-gray-500 text-xs">Start mentoring students or create posts to see activity here</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Mentorship Requests */}
            <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="p-6 border-b border-gray-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-white">Mentorship Requests</h3>
                  {pendingRequests.length > 0 && (
                    <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                      {pendingRequests.length} pending
                    </span>
                  )}
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {pendingRequests.length > 0 ? (
                    pendingRequests.map((request) => (
                      <div key={request.id} className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm font-medium">
                            {request.studentName.split(' ').map(n => n[0]).join('').toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1">
                          <p className="text-white text-sm font-medium">{request.studentName}</p>
                          <p className="text-gray-400 text-xs">
                            {request.studentBranch}, Batch {request.studentBatchYear}
                          </p>
                          {request.message && (
                            <p className="text-gray-500 text-xs mt-1 truncate">
                              "{request.message.substring(0, 60)}..."
                            </p>
                          )}
                        </div>
                        <div className="flex space-x-2">
                          <button 
                            onClick={() => navigate('/alumni/mentorships')}
                            className="text-green-400 hover:text-green-300 text-sm px-2 py-1 rounded border border-green-400 hover:bg-green-400/10"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-400 text-sm">No pending requests</p>
                      <p className="text-gray-500 text-xs">New mentorship requests will appear here</p>
                    </div>
                  )}
                </div>
                {pendingRequests.length > 3 && (
                  <div className="mt-4 pt-4 border-t border-gray-800">
                    <button 
                      onClick={() => navigate('/alumni/mentorships')}
                      className="w-full text-blue-400 hover:text-blue-300 text-sm"
                    >
                      View all requests ({pendingRequests.length})
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default AlumniDashboard;
