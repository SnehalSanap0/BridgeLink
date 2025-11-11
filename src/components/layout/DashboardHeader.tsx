import React, { useState, useEffect } from 'react';
import { Bell, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useNavigate } from 'react-router-dom';
import NotificationDropdown from '../notifications/NotificationDropdown';

interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
  isProfileOpen: boolean;
  onToggleProfile: () => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  title,
  subtitle,
  isProfileOpen,
  onToggleProfile
}) => {
  const { user, signOut } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const navigate = useNavigate();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const handleSettingsClick = () => {
    // Navigate to settings page based on user role
    const role = user?.role;
    if (role === 'admin') {
      navigate('/admin/settings');
    } else if (role === 'alumni') {
      navigate('/alumni/settings');
    } else if (role === 'student') {
      navigate('/student/settings');
    }
    onToggleProfile();
  };

  // Close notification dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (isNotificationOpen && !target.closest('.notification-dropdown')) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isNotificationOpen]);

  return (
    <header style={{ backgroundColor: 'rgb(22, 22, 24)' }} className="shadow-sm border-b border-gray-800 flex-shrink-0">
      <div className="px-6 py-4 pl-18">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
            <p className="text-gray-400">
              {subtitle || `Welcome back, ${user?.firstName || 'User'}`}
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative notification-dropdown">
              <button 
                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                className="p-2 text-gray-400 hover:text-white relative transition-colors"
              >
                <Bell className="w-6 h-6" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-gray-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              
              {isNotificationOpen && (
                <NotificationDropdown
                  notifications={notifications}
                  onMarkAsRead={markAsRead}
                  onMarkAllAsRead={markAllAsRead}
                  onDeleteNotification={deleteNotification}
                  onClose={() => setIsNotificationOpen(false)}
                />
              )}
            </div>
            <div className="relative profile-dropdown">
              <button 
                onClick={onToggleProfile}
                className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center hover:bg-gray-500 transition-colors"
              >
                <span className="text-white text-sm font-medium">
                  {user?.firstName?.charAt(0).toUpperCase() || 'U'}
                </span>
              </button>
              
              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-lg border border-gray-800 shadow-lg z-50" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
                  <div className="p-4 border-b border-gray-800">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-medium">
                          {user?.firstName?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </div>
                      <div>
                        <p className="text-white font-medium">
                          {user?.firstName ? user.firstName.charAt(0).toUpperCase() + user.firstName.slice(1).toLowerCase() : ''} {user?.lastName ? user.lastName.charAt(0).toUpperCase() + user.lastName.slice(1).toLowerCase() : ''}
                        </p>
                        <p className="text-gray-400 text-sm capitalize">
                          {user?.role || 'User'}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={handleSettingsClick}
                      className="w-full text-left px-3 py-2 text-gray-300 hover:bg-gray-700 rounded-lg transition-colors flex items-center space-x-2 mb-1"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Settings</span>
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          await signOut();
                          onToggleProfile();
                        } catch (error) {
                          console.error('Logout failed:', error);
                        }
                      }}
                      className="w-full text-left px-3 py-2 text-gray-300 hover:bg-gray-700 rounded-lg transition-colors flex items-center space-x-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
