import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Users, GraduationCap, Download, Calendar, MessageCircle, BookOpen } from 'lucide-react';
import { adminSidebarItems } from '../../constants/sidebarItems';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';
import { 
  getAdminDashboardStats, 
  type AdminDashboardStats
} from '../../services/adminService';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [stats, setStats] = useState<AdminDashboardStats>({
    totalStudents: 0,
    totalAlumni: 0,
    activeMentorships: 0,
    totalPosts: 0,
    totalEvents: 0,
    recentSignups: 0
  });

  const sidebarItems = adminSidebarItems.map(item => 
    item.href === '/admin/dashboard' ? { ...item, isActive: true } : item
  );

  useEffect(() => {
    const fetchAdminData = async () => {
      if (!user?.college || !user?.branch) {
        console.error('Admin user missing college or branch information');
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // Fetch all admin data in parallel
        const dashboardStats = await getAdminDashboardStats(user.college, user.branch);
        setStats(dashboardStats);
      } catch (error) {
        console.error('Error fetching admin dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, [user?.college, user?.branch]);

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
          title="Admin Dashboard"
          subtitle={`${user?.college || 'College'} - ${user?.branch || 'Branch'} | Welcome back, ${user?.firstName || 'Admin'}`}
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center mb-4">
                <Users className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Manage Users</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">Add, edit, or remove student and alumni accounts</p>
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                Manage Users
              </button>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center mb-4">
                <Calendar className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Event Management</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">Create and manage alumni events and networking sessions</p>
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                Manage Events
              </button>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center mb-4">
                <Download className="w-8 h-8 text-gray-400 mr-3" />
                <h3 className="text-lg font-semibold text-white">Generate Reports</h3>
              </div>
              <p className="text-gray-400 text-sm mb-4">Export user data and generate comprehensive reports</p>
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors border border-gray-600">
                Generate Reports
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
                  <p className="text-gray-400 text-sm">Total Students</p>
                  <p className="text-2xl font-bold text-white">{stats.totalStudents}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <GraduationCap className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Total Alumni</p>
                  <p className="text-2xl font-bold text-white">{stats.totalAlumni}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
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

            <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-700">
                  <BookOpen className="w-6 h-6 text-gray-400" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Total Posts</p>
                  <p className="text-2xl font-bold text-white">{stats.totalPosts}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
            <div className="p-6 border-b border-gray-800">
              <h3 className="text-xl font-semibold text-white">Recent Activity</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-white text-sm">New student registration: John Doe</p>
                    <p className="text-gray-400 text-xs">2 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-white text-sm">Alumni profile updated: Jane Smith</p>
                    <p className="text-gray-400 text-xs">4 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  <div className="flex-1">
                    <p className="text-white text-sm">New admin account created</p>
                    <p className="text-gray-400 text-xs">1 day ago</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default AdminDashboard;
