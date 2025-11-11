import React from 'react';
import { IoChevronBack, IoChevronForward } from 'react-icons/io5';
import AnimatedLogo from '../AnimatedLogo';

export interface SidebarItem {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  href?: string;
  isActive?: boolean;
}

interface DashboardSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  items: SidebarItem[];
}

const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  items
}) => {
  return (
    <div className={`${isCollapsed ? 'w-24' : 'w-64'} bg-black shadow-lg flex flex-col h-screen overflow-hidden transition-all duration-300 relative z-10`}>
      <div className="flex items-center justify-between px-4 bg-black" style={{ height: '88px' }}>
        {!isCollapsed && (
          <a href="/" className="flex items-center space-x-1 hover:opacity-80 transition-opacity cursor-pointer">
            <AnimatedLogo size="md" />
            <span className="text-2xl font-bold text-white">BridgeLink</span>
          </a>
        )}
        {isCollapsed && (
          <div className="flex justify-center w-full">
            <AnimatedLogo size="md" />
          </div>
        )}
        <button 
          onClick={onToggleCollapse}
          className="p-2 text-gray-400 hover:text-white transition-colors"
        >
          {isCollapsed ? <IoChevronForward className="w-5 h-5" /> : <IoChevronBack className="w-5 h-5" />}
        </button>
      </div>
      
      <nav className="mt-8 flex-1">
        <div className={`${isCollapsed ? 'px-2' : 'px-4'} space-y-2`}>
          {items.map((item, index) => {
            const Icon = item.icon;
            const baseClasses = `flex items-center ${isCollapsed ? 'justify-center px-2 py-3' : 'px-4 py-2'} text-gray-300 rounded-lg transition-all duration-300`;
            const activeClasses = item.isActive ? 'bg-gray-800' : 'hover:bg-gray-800';
            
            if (item.href) {
              return (
                <a 
                  key={index}
                  href={item.href} 
                  className={`${baseClasses} ${activeClasses}`}
                >
                  <Icon className="w-5 h-5" />
                  {!isCollapsed && <span className="ml-3">{item.label}</span>}
                </a>
              );
            }
            
            return (
              <div 
                key={index}
                className={`${baseClasses} ${activeClasses} cursor-pointer`}
              >
                <Icon className="w-5 h-5" />
                {!isCollapsed && <span className="ml-3">{item.label}</span>}
              </div>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default DashboardSidebar;
