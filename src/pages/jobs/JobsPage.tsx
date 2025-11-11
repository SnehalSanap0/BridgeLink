import React, { useEffect, useState } from "react";
import JobList from "../../components/jobs/JobList";
import JobDetail from "../../components/jobs/JobDetail";
import { useAuthStore } from "@/store/useAuthStore";
import { useJobsStore } from '../../store/useJobsStore';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useApplicationsStore } from "../../store/useApplicationsStore";
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';
import { ArrowLeft } from 'lucide-react';
import { studentSidebarItems } from '../../constants/sidebarItems';

const JobsPage: React.FC = () => {
  const { jobs, loading, fetchJobs } = useJobsStore();
  const { addApplication, loading: applicationLoading } = useApplicationsStore();
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { user } = useAuthStore();

  const sidebarItems = studentSidebarItems.map(item => 
    item.href === '/student/jobs' ? { ...item, isActive: true } : item
  );

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleSelectJob = (id: string) => {
    setSelectedJob(id);
  };

  const job = jobs.find((j) => j.id === selectedJob);

  const handleApplicationSubmit = async (applicationData: {
    coverLetter: string;
    resumeUrl?: string;
    resumePublicId?: string;
  }) => {
    if (!user || !selectedJob) return;

    try {
      await addApplication({
        jobId: selectedJob,
        userId: user.uid,
        applicantName: (user.firstName && user.lastName) ? `${user.firstName} ${user.lastName}` : user.email || 'Anonymous',
        coverLetter: applicationData.coverLetter,
        resumeUrl: applicationData.resumeUrl,
        resumePublicId: applicationData.resumePublicId
      });
      alert("Applied successfully!");
      setSelectedJob(null);
    } catch (error) {
      console.error("Error applying:", error);
      alert("Failed to apply!");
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
          title="Jobs"
          subtitle={selectedJob ? "Job Details" : "Available Opportunities"}
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {loading ? (
            <LoadingSpinner fullScreen={false} />
          ) : (
            <>
              {selectedJob && (
                <button
                  onClick={() => setSelectedJob(null)}
                  className="mb-6 flex items-center text-gray-400 hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Jobs
                </button>
              )}
              {!selectedJob ? (
                <JobList jobs={jobs} onSelectJob={handleSelectJob} />
              ) : (
                <JobDetail job={job!} onApply={handleApplicationSubmit} loading={applicationLoading} />
              )}
            </>
          )}
        </DashboardContent>
      </DashboardMainContent>
      
    </DashboardLayout>
  );
};

export default JobsPage;
