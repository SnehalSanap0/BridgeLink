import React, { useState, useEffect } from 'react';
import { adminSidebarItems } from '../../constants/sidebarItems';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';

const AdminMentorshipPage: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const sidebarItems = adminSidebarItems.map(item => 
    item.href === '/admin/mentorships' ? { ...item, isActive: true } : item
  );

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

  return (
    <DashboardLayout>
      <DashboardSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        items={sidebarItems}
      />
      <DashboardMainContent>
        <DashboardHeader
          title="Mentorship Overview"
          subtitle="Monitor mentorship activities across your institution"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          <div className="max-w-6xl mx-auto">
            <div className="text-center py-12 rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="text-gray-400 text-4xl mb-4">🚧</div>
              <h3 className="text-lg font-medium text-white mb-2">Coming Soon</h3>
              <p className="text-gray-400">
                Admin mentorship analytics and management features are under development.
              </p>
            </div>
          </div>
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default AdminMentorshipPage;
