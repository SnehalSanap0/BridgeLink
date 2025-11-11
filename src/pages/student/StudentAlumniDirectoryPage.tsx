import React, { useState, useEffect } from 'react';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent,
} from '../../components/layout';
import { studentSidebarItems } from '../../constants/sidebarItems';
import StudentAlumniDirectory from '../../components/student/StudentAlumniDirectory';

const StudentAlumniDirectoryPage: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const sidebarItems = studentSidebarItems.map(item => 
    item.href === '/student/alumni' ? { ...item, isActive: true } : item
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
          title="Alumni Directory"
          subtitle="Connect with alumni from your branch"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          <StudentAlumniDirectory />
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default StudentAlumniDirectoryPage;
