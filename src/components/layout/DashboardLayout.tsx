import React from 'react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex overflow-hidden bg-black">
      {children}
    </div>
  );
};

export default DashboardLayout;
