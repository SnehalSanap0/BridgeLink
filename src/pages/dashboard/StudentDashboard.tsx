
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Users, MessageCircle, BookOpen, Calendar, Video, Trophy, TrendingUp } from 'lucide-react';
import { studentSidebarItems } from '../../constants/sidebarItems';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';
import { useNavigate } from 'react-router-dom';
import { getLatestRoom } from '../../services/meetingStorage';
import { 
  getStudentDashboardStats, 
  getUpcomingEvents,
  type UpcomingEvent
} from '../../services/dashboardService';
import { getOverallLeaders, type LeaderboardEntry } from '../../services/leaderboardService';

const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [showJoinModal, setShowJoinModal] = useState(false);
  const navigate = useNavigate();
  const [latestRoom, setLatestRoom] = useState<string | null>(null);
  
  // Real data state
  const [stats, setStats] = useState({
    mentorshipRequests: 0,
    activeMentorships: 0,
    eventsRegistered: 0,
    postsCreated: 0,
    totalPoints: 0,
    rank: 0
  });
  const [upcomingEvents, setUpcomingEvents] = useState<UpcomingEvent[]>([]);
  const [topAlumni, setTopAlumni] = useState<LeaderboardEntry[]>([]);

  const sidebarItems = studentSidebarItems.map((item) =>
    item.href === "/student/dashboard" ? { ...item, isActive: true } : item
  );

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.uid) return;
      
      setLoading(true);
      try {
        // Fetch all dashboard data in parallel
        const [studentStats, events, leaders] = await Promise.all([
          getStudentDashboardStats(user.uid),
          getUpcomingEvents(3),
          getOverallLeaders(5)
        ]);

        setStats(studentStats);
        setUpcomingEvents(events);
        setTopAlumni(leaders);
      } catch (error) {
        console.error('Error fetching student dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user?.uid]);

  // Watch for latest meeting availability via localStorage
  useEffect(() => {
    setLatestRoom(getLatestRoom());
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'latestMeetingRoom') {
        setLatestRoom(getLatestRoom());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (isProfileOpen && !target.closest(".profile-dropdown")) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isProfileOpen]);

  // Handle keyboard events for modal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (showJoinModal) {
        if (event.key === 'Escape') {
          setShowJoinModal(false);
          setJoinCode('');
        } else if (event.key === 'Enter' && joinCode.trim()) {
          const code = joinCode.trim();
          navigate(`/meet/${code}`);
          setShowJoinModal(false);
          setJoinCode('');
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showJoinModal, joinCode, navigate]);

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
          title="Student Dashboard"
          subtitle={`Welcome back, ${user?.firstName || "Student"}`}
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {/* Meeting Notification Banner */}
          {latestRoom && (
            <div className="mb-6 rounded-lg border border-blue-500 bg-blue-600/10 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-white font-medium">A new meeting is available</p>
                  <p className="text-gray-300 text-sm">Code: <span className="font-mono">{latestRoom}</span></p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/meet/${latestRoom}`)}
                    className="px-3 py-2 text-sm rounded-lg border border-blue-500 bg-blue-600 text-white hover:bg-blue-500"
                  >
                    Join Now
                  </button>
                  <button
                    onClick={() => setLatestRoom(null)}
                    className="px-3 py-2 text-sm rounded-lg border border-gray-700 bg-gray-800 text-white hover:bg-gray-700"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div
              className="rounded-lg p-6 border border-gray-800 flex flex-col h-full"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center mb-4">
                <Users className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">
                  Find Alumni
                </h3>
              </div>
              <p className="text-gray-400 text-sm mb-4 flex-grow">
                Connect with alumni from your branch and beyond
              </p>
              <a href="/student/alumni" className="block w-full">
                <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                  Browse Alumni
                </button>
              </a>
            </div>

            <div
              className="rounded-lg p-6 border border-gray-800 flex flex-col h-full"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center mb-4">
                <MessageCircle className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">
                  Request Mentorship
                </h3>
              </div>
              <p className="text-gray-400 text-sm mb-4 flex-grow">
                Get guidance from experienced professionals
              </p>
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                Find Mentors
              </button>
            </div>

            <div
              className="rounded-lg p-6 border border-gray-800 flex flex-col h-full"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center mb-4">
                <BookOpen className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">
                  Career Resources
                </h3>
              </div>
              <p className="text-gray-400 text-sm mb-4 flex-grow">
                Access career guides, tips, and opportunities
              </p>
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                View Resources
              </button>
            </div>

            {/* Join Meeting */}
            <div
              className="rounded-lg p-6 border border-gray-800 flex flex-col h-full"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center mb-4">
                <Video className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Join Meeting</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4 flex-grow">
                Enter a meeting code to join a video call with alumni
              </p>
              <button
                onClick={() => setShowJoinModal(true)}
                className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600"
              >
                Join by Code
              </button>
            </div>
          </div>

          {/* Events Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Upcoming Events
                </h2>
                <p className="text-gray-400 text-sm">
                  Join events organized by alumni
                </p>
              </div>
              <a
                href="/student/events"
                className="text-gray-400 hover:text-gray-300 text-sm font-medium"
              >
                View All Events
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {upcomingEvents.length > 0 ? (
                upcomingEvents.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-lg border border-gray-800 p-6"
                    style={{ backgroundColor: "rgb(30, 30, 32)" }}
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className="px-3 py-1 rounded-full text-xs font-medium text-white bg-gray-600">
                        {event.type || 'Event'}
                      </span>
                      {event.maxParticipants && (
                        <span className="px-2 py-1 rounded text-xs text-gray-400 bg-gray-700">
                          {event.registeredCount}/{event.maxParticipants}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-white mb-2">
                      {event.title}
                    </h3>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-gray-300 text-sm">
                        <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                        <span>
                          {event.date.toLocaleDateString()} {event.time && `at ${event.time}`}
                        </span>
                      </div>
                      {event.location && (
                        <div className="flex items-center text-gray-300 text-sm">
                          <Users className="w-4 h-4 mr-2 text-gray-400" />
                          <span>{event.location}</span>
                        </div>
                      )}
                      <div className="flex items-center text-gray-300 text-sm">
                        <Users className="w-4 h-4 mr-2 text-gray-400" />
                        <span>{event.registeredCount} registered</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => navigate('/student/events')}
                      className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
                    >
                      View Details
                    </button>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400 text-lg mb-2">No upcoming events</p>
                  <p className="text-gray-500 text-sm">Check back later for new events organized by alumni</p>
                  <button 
                    onClick={() => navigate('/student/events')}
                    className="mt-4 text-gray-400 hover:text-gray-300 text-sm"
                  >
                    Browse all events
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div
              className="rounded-lg p-6 border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <MessageCircle className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Active Mentorships</p>
                  <p className="text-2xl font-bold text-white">{stats.activeMentorships}</p>
                </div>
              </div>
            </div>

            <div
              className="rounded-lg p-6 border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <Calendar className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Events Registered</p>
                  <p className="text-2xl font-bold text-white">{stats.eventsRegistered}</p>
                </div>
              </div>
            </div>

            <div
              className="rounded-lg p-6 border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <BookOpen className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Posts Created</p>
                  <p className="text-2xl font-bold text-white">{stats.postsCreated}</p>
                </div>
              </div>
            </div>

            <div
              className="rounded-lg p-6 border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <Trophy className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Activity Points</p>
                  <p className="text-2xl font-bold text-white">{stats.totalPoints}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity & Featured Alumni */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Activity */}
            <div
              className="rounded-lg border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="p-6 border-b border-gray-800">
                <h3 className="text-xl font-semibold text-white">
                  Your Activity Summary
                </h3>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-white text-sm">
                        {stats.mentorshipRequests} mentorship requests sent
                      </p>
                      <p className="text-gray-400 text-xs">Total requests</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-white text-sm">
                        {stats.activeMentorships} active mentorships
                      </p>
                      <p className="text-gray-400 text-xs">Currently learning from alumni</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-white text-sm">
                        {stats.postsCreated} posts shared
                      </p>
                      <p className="text-gray-400 text-xs">Contributing to community</p>
                    </div>
                  </div>
                  {stats.totalPoints === 0 && (
                    <div className="text-center py-4">
                      <TrendingUp className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                      <p className="text-gray-400 text-sm">Start your journey!</p>
                      <p className="text-gray-500 text-xs">Connect with alumni and participate in events</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Top Alumni */}
            <div
              className="rounded-lg border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="p-6 border-b border-gray-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-white">
                    Top Alumni
                  </h3>
                  <button 
                    onClick={() => navigate('/student/leaderboard')}
                    className="text-gray-400 hover:text-gray-300 text-sm"
                  >
                    View Leaderboard
                  </button>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {topAlumni.length > 0 ? (
                    topAlumni.map((alumni) => (
                      <div key={alumni.id} className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm font-medium">
                            {alumni.initials}
                          </span>
                        </div>
                        <div className="flex-1">
                          <p className="text-white text-sm font-medium">
                            {alumni.name}
                          </p>
                          <p className="text-gray-400 text-xs">
                            {alumni.points} points • {alumni.college}
                          </p>
                          {alumni.badges && alumni.badges.length > 0 && (
                            <p className="text-gray-400 text-xs">
                              {alumni.badges[0]}
                            </p>
                          )}
                        </div>
                        <button 
                          onClick={() => navigate('/student/alumni')}
                          className="text-gray-400 hover:text-gray-300 text-sm px-2 py-1 rounded hover:bg-gray-700"
                        >
                          Connect
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-400 text-sm">No alumni data yet</p>
                      <p className="text-gray-500 text-xs">Check back later to see top contributors</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </DashboardContent>
      </DashboardMainContent>

      {/* Join Meeting Modal */}
      {showJoinModal && (
        <div 
          className="fixed inset-0 flex items-center justify-center"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 9999,
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowJoinModal(false);
              setJoinCode('');
            }
          }}
        >
          <div 
            className="bg-gray-900 rounded-lg p-6 w-full max-w-md mx-4 border border-gray-700"
            style={{
              backgroundColor: '#1a1a1a',
              border: '1px solid #374151',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '400px',
              width: '100%',
              margin: '0 16px'
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Join Meeting</h3>
              <button
                onClick={() => {
                  setShowJoinModal(false);
                  setJoinCode('');
                }}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              Enter the meeting code shared by an alumni to join the video call
            </p>
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Enter meeting code (e.g., meet-abc123)"
              className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2 mb-4 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
              autoFocus
            />
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowJoinModal(false);
                  setJoinCode('');
                }}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const code = joinCode.trim();
                  if (code) {
                    navigate(`/meet/${code}`);
                    setShowJoinModal(false);
                    setJoinCode('');
                  }
                }}
                disabled={!joinCode.trim()}
                className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg transition-colors border border-blue-500"
              >
                Join Meeting
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentDashboard;
