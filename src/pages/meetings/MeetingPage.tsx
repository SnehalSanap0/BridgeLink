import React, { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import MeetingRoom from '../../components/meetings/MeetingRoom';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';
import { useAuth } from '../../contexts/AuthContext';
import { studentSidebarItems, alumniSidebarItems, adminSidebarItems } from '../../constants/sidebarItems';

const MeetingPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const [copied, setCopied] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Get appropriate sidebar items based on user role
  const getSidebarItems = () => {
    if (!user) return studentSidebarItems;
    switch (user.role) {
      case 'admin':
        return adminSidebarItems;
      case 'alumni':
        return alumniSidebarItems;
      default:
        return studentSidebarItems;
    }
  };

  const sidebarItems = getSidebarItems();

  const shareLink = useMemo(() => {
    if (!roomId) return '';
    let origin = '';
    try {
      origin = window.location.origin;
    } catch {}
    return `${origin}/meet/${roomId}`;
  }, [roomId]);

  if (!roomId) {
    return (
      <DashboardLayout>
        <DashboardSidebar
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
          items={sidebarItems}
        />
        <DashboardMainContent>
          <DashboardHeader
            title="Invalid Meeting"
            subtitle="No room ID provided"
            isProfileOpen={isProfileOpen}
            onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
          />
          <DashboardContent>
            <div className="rounded-lg border border-gray-800 p-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <h2 className="text-white text-xl font-semibold mb-2">Invalid Meeting</h2>
              <p className="text-gray-400 mb-4">No room ID provided. Please go back and create or join a meeting.</p>
              <Link to="/" className="text-blue-400 hover:text-blue-300">Go Home</Link>
            </div>
          </DashboardContent>
        </DashboardMainContent>
      </DashboardLayout>
    );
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
          title={`Meeting: ${roomId}`}
          subtitle="Share this code with participants to join"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          <div className="mb-4">
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(roomId || '');
                    setCopied('code');
                    setTimeout(() => setCopied(null), 2000);
                  } catch {
                    // Handle clipboard error silently
                  }
                }}
                className="px-3 py-2 text-sm rounded-lg border border-gray-700 bg-gray-800 text-white hover:bg-gray-700"
              >
                Copy Code
              </button>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareLink);
                    setCopied('link');
                    setTimeout(() => setCopied(null), 2000);
                  } catch {
                    // Handle clipboard error silently
                  }
                }}
                className="px-3 py-2 text-sm rounded-lg border border-blue-500 bg-blue-600 text-white hover:bg-blue-500"
              >
                Copy Link
              </button>
              <a
                href={`https://meet.jit.si/${encodeURIComponent(roomId)}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 text-sm rounded-lg border border-gray-700 bg-gray-800 text-white hover:bg-gray-700"
              >
                Open in New Tab
              </a>
            </div>
            {copied && (
              <div className="mb-4 text-xs text-green-400">
                {copied === 'code' ? 'Meeting code copied to clipboard.' : 'Meeting link copied to clipboard.'}
              </div>
            )}
          </div>
          <MeetingRoom roomId={roomId} userName={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() || user?.email || 'Guest'} />
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default MeetingPage;
