import React, { useState, useEffect } from "react";
import ApplicationCard from "../../components/jobs/ApplicationCard";
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent,
  type SidebarItem 
} from '../../components/layout';
import { BarChart3, GraduationCap, MessageCircle, BookOpen, Calendar, Volleyball, Settings, ArrowLeft, Users } from 'lucide-react';
import { useApplicationsStore } from '../../store/useApplicationsStore';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuthStore } from '@/store/useAuthStore';
import { useSearchParams } from 'react-router-dom';

const ApplicantsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get('jobId');
  const jobTitle = searchParams.get('jobTitle');
  
  const { fetchApplicationsByJob, updateApplicationStatus } = useApplicationsStore();
  const { user } = useAuthStore();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [applicants, setApplicants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const sidebarItems: SidebarItem[] = user?.role === 'admin' ? [
    { icon: BarChart3, label: 'Dashboard', href: '/admin/dashboard' },
    { icon: GraduationCap, label: 'Alumni Directory' },
    { icon: MessageCircle, label: 'Mentorships' },
    { icon: BookOpen, label: 'Resources' },
    { icon: Calendar, label: 'Events' },
    { icon: Volleyball, label: 'Jobs', href: '/admin/manage-jobs' },
    { icon: Settings, label: 'Settings' }
  ] : [
    { icon: BarChart3, label: 'Dashboard', href: '/alumni/dashboard' },
    { icon: Users, label: 'Alumni Directory' },
    { icon: MessageCircle, label: 'Mentorships' },
    { icon: Calendar, label: 'Events' },
    { icon: Volleyball, label: 'Jobs', href: '/alumni/jobs' },
    { icon: Settings, label: 'Settings' }
  ];

  useEffect(() => {
    if (jobId) {
      loadApplications();
    }
  }, [jobId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadApplications = async () => {
    if (!jobId) return;
    
    setLoading(true);
    try {
      const applications = await fetchApplicationsByJob(jobId);
      setApplicants(applications);
    } catch (error) {
      console.error('Error loading applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (applicationId: string, status: 'Accepted' | 'Rejected') => {
    try {
      await updateApplicationStatus(applicationId, status);
      // Refresh applications
      await loadApplications();
      alert(`Application ${status.toLowerCase()} successfully!`);
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update application status!');
    }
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
          title="Job Applications"
          subtitle={jobTitle ? `Applications for: ${jobTitle}` : 'View job applications'}
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          <button
            onClick={() => window.history.back()}
            className="mb-6 flex items-center text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Jobs
          </button>

          {loading ? (
            <LoadingSpinner fullScreen={false} />
          ) : (
            <>
              {applicants.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {applicants.map((app) => (
                    <div key={app.id} className="relative">
                      <ApplicationCard
                        applicantName={app.applicantName}
                        coverLetter={app.coverLetter}
                        status={app.status}
                      />
                      {user?.role === 'alumni' && app.status === 'Pending' && (
                        <div className="absolute bottom-4 right-4 flex space-x-2">
                          <button
                            onClick={() => handleStatusUpdate(app.id, 'Accepted')}
                            className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors border border-gray-600"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(app.id, 'Rejected')}
                            className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors border border-gray-600"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400 text-lg">No applications received yet</p>
                  <p className="text-gray-500 text-sm">Applications will appear here when students apply to this job.</p>
                </div>
              )}
            </>
          )}
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default ApplicantsPage;
