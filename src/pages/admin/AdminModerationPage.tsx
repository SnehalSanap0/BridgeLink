import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Flag, 
  EyeOff, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Filter,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { socialService } from '../../services/socialService';
import { PostCard } from '../../components/social';
import { adminSidebarItems } from '../../constants/sidebarItems';
import {
  DashboardLayout,
  DashboardSidebar,
  DashboardHeader,
  DashboardMainContent,
  DashboardContent,
} from '../../components/layout';
import type { Report, Post, ReportStatus } from '../../types/social';

const AdminModerationPage: React.FC = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [reportedPosts, setReportedPosts] = useState<{ [key: string]: Post }>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<ReportStatus | 'all'>('open');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const sidebarItems = adminSidebarItems.map(item => 
    item.href === '/admin/moderation' ? { ...item, isActive: true } : item
  );

  useEffect(() => {
    if (user?.role === 'admin') {
      loadReports();
    }
  }, [user, selectedStatus]);

  const loadReports = async () => {
    try {
      const reportsData = await socialService.getReports(
        selectedStatus === 'all' ? undefined : selectedStatus,
        50
      );
      setReports(reportsData);

      // Load reported posts
      const postIds = [...new Set(reportsData
        .filter(report => report.targetType === 'post')
        .map(report => report.targetId)
      )];

      const postsData: { [key: string]: Post } = {};
      for (const postId of postIds) {
        try {
          const post = await socialService.getPostById(postId);
          if (post) {
            postsData[postId] = post;
          }
        } catch (error) {
          console.error(`Error loading post ${postId}:`, error);
        }
      }
      setReportedPosts(postsData);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadReports();
    setIsRefreshing(false);
  };

  const handleResolveReport = async (reportId: string, actionType: 'dismiss' | 'hide' | 'delete') => {
    if (!user) return;
    
    setActionLoading(reportId);
    try {
      await socialService.resolveReport(
        reportId,
        {
          type: actionType === 'dismiss' ? 'restore' : actionType,
          adminNotes: `Action taken by ${user.firstName} ${user.lastName}`
        },
        user.uid
      );
      
      await loadReports();
    } catch (error) {
      console.error('Error resolving report:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const getReportReasonLabel = (reason: string) => {
    const reasonMap: { [key: string]: string } = {
      inappropriate_content: 'Inappropriate Content',
      spam: 'Spam',
      harassment: 'Harassment',
      false_information: 'False Information',
      copyright_violation: 'Copyright Violation',
      other: 'Other'
    };
    return reasonMap[reason] || reason;
  };

  const getStatusColor = (status: ReportStatus) => {
    switch (status) {
      case 'open': return 'text-red-400 bg-red-500/10';
      case 'under_review': return 'text-yellow-400 bg-yellow-500/10';
      case 'resolved': return 'text-green-400 bg-green-500/10';
      case 'dismissed': return 'text-gray-400 bg-gray-500/10';
      default: return 'text-gray-400 bg-gray-500/10';
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (user?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield className="text-gray-400 mx-auto mb-4" size={48} />
          <p className="text-gray-400">Access denied. Admin privileges required.</p>
        </div>
      </div>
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
          title="Content Moderation"
          subtitle="Review and manage reported content"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-4 mb-6">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center space-x-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
              <span className="font-medium">Refresh</span>
            </button>
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-2 mb-6">
            <Filter className="text-gray-400" size={16} />
            <span className="text-gray-300 font-medium">Filter by status:</span>
            <div className="flex space-x-2">
              {(['all', 'open', 'under_review', 'resolved', 'dismissed'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setSelectedStatus(status)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    selectedStatus === status
                      ? 'bg-gray-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {status === 'all' ? 'All' : status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </button>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="rounded-lg p-4 border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center space-x-2">
                <Flag className="text-red-400" size={20} />
                <div>
                  <p className="text-2xl font-bold text-white">
                    {reports.filter(r => r.status === 'open').length}
                  </p>
                  <p className="text-gray-400 text-sm">Open Reports</p>
                </div>
              </div>
            </div>
            
            <div className="rounded-lg p-4 border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center space-x-2">
                <AlertTriangle className="text-yellow-400" size={20} />
                <div>
                  <p className="text-2xl font-bold text-white">
                    {reports.filter(r => r.status === 'under_review').length}
                  </p>
                  <p className="text-gray-400 text-sm">Under Review</p>
                </div>
              </div>
            </div>
            
            <div className="rounded-lg p-4 border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center space-x-2">
                <CheckCircle className="text-green-400" size={20} />
                <div>
                  <p className="text-2xl font-bold text-white">
                    {reports.filter(r => r.status === 'resolved').length}
                  </p>
                  <p className="text-gray-400 text-sm">Resolved</p>
                </div>
              </div>
            </div>
            
            <div className="rounded-lg p-4 border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="flex items-center space-x-2">
                <XCircle className="text-gray-400" size={20} />
                <div>
                  <p className="text-2xl font-bold text-white">
                    {reports.filter(r => r.status === 'dismissed').length}
                  </p>
                  <p className="text-gray-400 text-sm">Dismissed</p>
                </div>
              </div>
            </div>
          </div>

          {/* Reports List */}
        <div className="space-y-6 mt-8">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          ) : reports.length > 0 ? (
            reports.map((report) => (
              <div key={report.id} className="rounded-lg p-6 border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center">
                      <Flag className="text-red-400" size={20} />
                    </div>
                    
                    <div>
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-white font-semibold">
                          {report.targetType === 'post' ? 'Post' : 'Comment'} Reported
                        </h3>
                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(report.status)}`}>
                          {report.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </span>
                      </div>
                      
                      <div className="text-gray-400 text-sm space-y-1">
                        <p><span className="font-medium">Reason:</span> {getReportReasonLabel(report.reason)}</p>
                        <p><span className="font-medium">Reported by:</span> {report.reporterName}</p>
                        <p><span className="font-medium">Date:</span> {formatDate(report.createdAt)}</p>
                        {report.description && (
                          <p><span className="font-medium">Details:</span> {report.description}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {report.status === 'open' && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleResolveReport(report.id, 'dismiss')}
                        disabled={actionLoading === report.id}
                        className="flex items-center space-x-1 bg-gray-600 hover:bg-gray-500 text-white px-3 py-1 rounded text-sm transition-colors"
                      >
                        <XCircle size={14} />
                        <span>Dismiss</span>
                      </button>
                      
                      <button
                        onClick={() => handleResolveReport(report.id, 'hide')}
                        disabled={actionLoading === report.id}
                        className="flex items-center space-x-1 bg-yellow-600 hover:bg-yellow-500 text-white px-3 py-1 rounded text-sm transition-colors"
                      >
                        <EyeOff size={14} />
                        <span>Hide</span>
                      </button>
                      
                      <button
                        onClick={() => handleResolveReport(report.id, 'delete')}
                        disabled={actionLoading === report.id}
                        className="flex items-center space-x-1 bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-sm transition-colors"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Show reported content */}
                {report.targetType === 'post' && reportedPosts[report.targetId] && (
                  <div className="mt-4 border-t border-gray-700 pt-4">
                    <h4 className="text-white font-medium mb-3">Reported Post:</h4>
                    <PostCard 
                      post={reportedPosts[report.targetId]} 
                      showActions={false}
                    />
                  </div>
                )}

                {report.resolvedAt && (
                  <div className="mt-4 p-3 rounded-lg border border-gray-600" style={{ backgroundColor: 'rgb(25, 25, 27)' }}>
                    <p className="text-gray-400 text-sm">
                      <span className="font-medium">Resolved:</span> {formatDate(report.resolvedAt)}
                      {report.adminNotes && (
                        <span className="block mt-1">
                          <span className="font-medium">Notes:</span> {report.adminNotes}
                        </span>
                      )}
                    </p>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <Shield className="text-gray-400 mx-auto mb-4" size={48} />
              <h3 className="text-white text-lg font-medium mb-2">No reports found</h3>
              <p className="text-gray-400">
                {selectedStatus === 'all' 
                  ? 'No content has been reported yet.'
                  : `No ${selectedStatus.replace('_', ' ')} reports found.`
                }
              </p>
            </div>
          )}
        </div>
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default AdminModerationPage;
