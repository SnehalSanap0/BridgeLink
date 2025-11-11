import React from 'react';

interface DashboardContentProps {
  children: React.ReactNode;
}

const DashboardContent: React.FC<DashboardContentProps> = ({ children }) => {
  return (
    <main className="p-6 flex-1 overflow-y-auto" style={{ backgroundColor: 'rgb(22, 22, 24)' }}>
      {children}
    </main>
  );
};

export default DashboardContent;
