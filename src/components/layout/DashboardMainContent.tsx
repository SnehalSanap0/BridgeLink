import React from 'react';

interface DashboardMainContentProps {
  children: React.ReactNode;
}

const DashboardMainContent: React.FC<DashboardMainContentProps> = ({ children }) => {
  return (
    <div 
      className="flex-1 flex flex-col h-screen overflow-hidden rounded-tl-[5rem] border-l border-t border-gray-600 relative z-0" 
      style={{ 
        backgroundColor: 'rgb(22, 22, 24)'
      }}
    >
      {children}
    </div>
  );
};

export default DashboardMainContent;
