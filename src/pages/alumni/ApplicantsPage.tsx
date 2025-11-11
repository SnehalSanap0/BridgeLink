import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, FileText, Download, Eye, User, Mail, Calendar, CheckCircle, XCircle, Clock, X } from 'lucide-react';
import { useApplicationsStore } from '../../store/useApplicationsStore';
import type { Application } from '../../store/useApplicationsStore';
import { alumniSidebarItems } from '../../constants/sidebarItems';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';

const ApplicantsPage: React.FC = () => {
  const { fetchApplicationsByJob, updateApplicationStatus, loading } = useApplicationsStore();
  const [applications, setApplications] = useState<Application[]>([]);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [viewingResume, setViewingResume] = useState<string | null>(null);

  // Get job details from URL params
  const urlParams = new URLSearchParams(window.location.search);
  const jobId = urlParams.get('jobId');
  const jobTitle = urlParams.get('jobTitle') || 'Job Applications';

  const sidebarItems = alumniSidebarItems.map(item => 
    item.href === '/alumni/jobs' ? { ...item, isActive: true } : item
  );

  const loadApplications = useCallback(async () => {
    if (!jobId) return;
    
    try {
      const apps = await fetchApplicationsByJob(jobId);
      setApplications(apps);
    } catch (error) {
      console.error('Error loading applications:', error);
    }
  }, [jobId, fetchApplicationsByJob]);

  useEffect(() => {
    if (jobId) {
      loadApplications();
    }
  }, [jobId, fetchApplicationsByJob, loadApplications]);


  const handleStatusUpdate = async (applicationId: string, status: "Pending" | "Accepted" | "Rejected") => {
    try {
      await updateApplicationStatus(applicationId, status);
      // Reload applications to get updated data
      await loadApplications();
      alert(`Application ${status.toLowerCase()} successfully!`);
    } catch (error) {
      console.error('Error updating application status:', error);
      alert('Failed to update application status!');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Accepted':
        return <CheckCircle className="w-5 h-5 text-gray-400" />;
      case 'Rejected':
        return <XCircle className="w-5 h-5 text-gray-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Accepted':
        return 'text-gray-300 bg-gray-700/50 border-gray-600';
      case 'Rejected':
        return 'text-gray-400 bg-gray-800/50 border-gray-700';
      default:
        return 'text-gray-300 bg-gray-700/50 border-gray-600';
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const formatDate = (date: any) => {
    if (!date) return 'Unknown';
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString();
  };

  const ApplicationCard: React.FC<{ application: Application }> = ({ application }) => (
    <div className="border border-gray-600 rounded-lg p-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gray-700 rounded-full">
            <User className="w-5 h-5 text-gray-300" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">{application.applicantName}</h3>
            <div className="flex items-center space-x-4 text-sm text-gray-400 mt-1">
              <div className="flex items-center space-x-1">
                <Calendar className="w-4 h-4" />
                <span>Applied {formatDate(application.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${getStatusColor(application.status)}`}>
          {getStatusIcon(application.status)}
          <span className="text-sm font-medium">{application.status}</span>
        </div>
      </div>

      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-300 mb-2">Cover Letter</h4>
        <p className="text-gray-400 text-sm leading-relaxed">
          {application.coverLetter.length > 200 
            ? `${application.coverLetter.substring(0, 200)}...` 
            : application.coverLetter}
        </p>
      </div>

      {application.resumeUrl && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-300 mb-2">Resume</h4>
          {application.resumeUrl.includes('cloudinary.com') ? (
            <div className="flex items-center space-x-3 p-3 bg-red-900/20 rounded-lg border border-red-700">
              <FileText className="w-5 h-5 text-red-400" />
              <div className="flex-1">
                <p className="text-red-300 text-sm font-medium">Resume (Cloudinary Error)</p>
                <p className="text-red-400 text-xs">This file has access issues. Please ask student to re-upload.</p>
              </div>
              <div className="flex space-x-2">
                <span className="px-3 py-1 bg-red-600 text-white text-xs rounded">
                  Upload Error
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center space-x-3 p-3 bg-gray-800 rounded-lg border border-gray-700"style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <FileText className="w-5 h-5 text-gray-400" />
              <div className="flex-1">
                <p className="text-white text-sm font-medium">Resume.pdf</p>
                <p className="text-gray-400 text-xs">Click to view or download</p>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setViewingResume(application.resumeUrl || null)}
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                  title="View Resume"
                >
                  <Eye className="w-4 h-4 text-gray-300" />
                </button>
                <a
                  href={application.resumeUrl}
                  download="resume.pdf"
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                  title="Download Resume"
                >
                  <Download className="w-4 h-4 text-gray-300" />
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        <button
          onClick={() => setSelectedApplication(application)}
          className="text-gray-400 hover:text-gray-300 text-sm font-medium"
        >
          View Details
        </button>
        
        {application.status === 'Pending' && (
          <div className="flex space-x-2">
            <button
              onClick={() => handleStatusUpdate(application.id, 'Accepted')}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
            >
              Accept
            </button>
            <button
              onClick={() => handleStatusUpdate(application.id, 'Rejected')}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded-lg transition-colors"
            >
              Reject
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const ApplicationDetailModal: React.FC = () => {
    if (!selectedApplication) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-800 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Application Details</h2>
              <button
                onClick={() => setSelectedApplication(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Applicant Info */}
              <div className="border border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-white mb-3">Applicant Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-gray-400 text-sm">Name</p>
                    <p className="text-white font-medium">{selectedApplication.applicantName}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Application Date</p>
                    <p className="text-white font-medium">{formatDate(selectedApplication.createdAt)}</p>
                  </div>
                  <div className="md:col-span-2">
                    <p className="text-gray-400 text-sm">Status</p>
                    <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full border ${getStatusColor(selectedApplication.status)}`}>
                      {getStatusIcon(selectedApplication.status)}
                      <span className="text-sm font-medium">{selectedApplication.status}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cover Letter */}
              <div className="border border-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-white mb-3">Cover Letter</h3>
                <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {selectedApplication.coverLetter}
                </p>
              </div>

              {/* Resume */}
              {selectedApplication.resumeUrl && (
                <div className="border border-gray-700 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-white mb-3">Resume</h3>
                  {selectedApplication.resumeUrl.includes('cloudinary.com') ? (
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-3 flex-1 p-3 bg-red-900/20 rounded-lg border border-red-700">
                        <FileText className="w-6 h-6 text-red-400" />
                        <div>
                          <p className="text-red-300 font-medium">Resume (Access Error)</p>
                          <p className="text-red-400 text-sm">This file has Cloudinary access issues. Student needs to re-upload.</p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <span className="px-4 py-2 bg-red-600 text-white rounded-lg">
                          Upload Error
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-3 flex-1 p-3 bg-gray-800 rounded-lg">
                        <FileText className="w-6 h-6 text-gray-400" />
                        <div>
                          <p className="text-white font-medium">Resume.pdf</p>
                          <p className="text-gray-400 text-sm">View or download the applicant's resume</p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setViewingResume(selectedApplication.resumeUrl || null)}
                          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors flex items-center space-x-2"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View</span>
                        </button>
                        <a
                          href={selectedApplication.resumeUrl}
                          download="resume.pdf"
                          className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors flex items-center space-x-2"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              {selectedApplication.status === 'Pending' && (
                <div className="flex justify-end space-x-4 pt-4 border-t border-gray-700">
                  <button
                    onClick={() => {
                      handleStatusUpdate(selectedApplication.id, 'Rejected');
                      setSelectedApplication(null);
                    }}
                    className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                  >
                    Reject Application
                  </button>
                  <button
                    onClick={() => {
                      handleStatusUpdate(selectedApplication.id, 'Accepted');
                      setSelectedApplication(null);
                    }}
                    className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                  >
                    Accept Application
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const ResumeViewerModal: React.FC = () => {
    if (!viewingResume) return null;

    // Don't show modal for Cloudinary URLs that will cause 401 errors
    if (viewingResume.includes('cloudinary.com')) {
      setViewingResume(null);
      return null;
    }

    return (
      <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-800 rounded-lg w-full h-full max-w-6xl max-h-[90vh] flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <h2 className="text-xl font-bold text-white">Resume Viewer</h2>
            <div className="flex items-center space-x-3">
              <a
                href={viewingResume}
                download="resume.pdf"
                className="inline-flex items-center px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded transition-colors"
              >
                <Download className="w-4 h-4 mr-1" />
                Download
              </a>
              <button
                onClick={() => setViewingResume(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>
          <div className="flex-1 p-4">
            <div className="w-full h-full">
              <embed
                src={viewingResume}
                type="application/pdf"
                className="w-full h-full border border-gray-600 rounded"
                title="Resume PDF"
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout>
      <DashboardSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        items={sidebarItems}
      />
      <DashboardMainContent>
        <DashboardHeader
          title="Job Applicants"
          subtitle={`Applications for: ${decodeURIComponent(jobTitle)}`}
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          <div className="mb-6">
            <button
              onClick={() => window.history.back()}
              className="flex items-center text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Jobs
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-400"></div>
            </div>
          ) : applications.length > 0 ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white">
                  {applications.length} Application{applications.length !== 1 ? 's' : ''}
                </h2>
                <div className="flex space-x-4 text-sm">
                  <span className="text-gray-400">
                    Pending: {applications.filter(app => app.status === 'Pending').length}
                  </span>
                  <span className="text-gray-300">
                    Accepted: {applications.filter(app => app.status === 'Accepted').length}
                  </span>
                  <span className="text-gray-400">
                    Rejected: {applications.filter(app => app.status === 'Rejected').length}
                  </span>
                </div>
              </div>

              <div className="grid gap-6">
                {applications.map((application) => (
                  <ApplicationCard key={application.id} application={application} />
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Mail className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400 text-lg">No applications yet</p>
              <p className="text-gray-500 text-sm">Applications will appear here when students apply for this job.</p>
            </div>
          )}
        </DashboardContent>
      </DashboardMainContent>

      <ApplicationDetailModal />
      <ResumeViewerModal />
    </DashboardLayout>
  );
};

export default ApplicantsPage;
