import React, { useState, useEffect } from "react";
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';
import { Trash2, Users } from 'lucide-react';
import { adminSidebarItems } from '../../constants/sidebarItems';
import JobCard from '../../components/jobs/JobCard';
import { useJobsStore } from '../../store/useJobsStore';
import LoadingSpinner from '../../components/LoadingSpinner';

const ManageJobsPage: React.FC = () => {
  const { jobs, loading, fetchJobs, deleteJob } = useJobsStore();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const sidebarItems = adminSidebarItems.map(item => 
    item.href === '/admin/manage-jobs' ? { ...item, isActive: true } : item
  );

  const handleDeleteJob = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this job?')) {
      try {
        await deleteJob(id);
        alert('Job deleted successfully!');
      } catch (error) {
        console.error('Error deleting job:', error);
        alert('Failed to delete job!');
      }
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
          title="Manage Jobs"
          subtitle="Admin panel for job postings"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {loading ? (
            <LoadingSpinner fullScreen={false} />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {jobs.map((job) => (
                  <div key={job.id} className="relative group">
                    <JobCard
                      title={job.title}
                      description={job.description}
                      type={job.type}
                      postedBy={job.postedByName}
                    />
                    <div className="absolute top-2 right-2 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => window.location.href = `/admin/applicants?jobId=${job.id}&jobTitle=${encodeURIComponent(job.title)}`}
                        className="bg-gray-700 hover:bg-gray-600 text-white p-2 rounded-full border border-gray-600 transition-colors"
                        title="View Applicants"
                      >
                        <Users className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteJob(job.id)}
                        className="bg-gray-700 hover:bg-gray-600 text-white p-2 rounded-full border border-gray-600 transition-colors"
                        title="Delete Job"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {jobs.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-gray-400">No jobs posted yet.</p>
                </div>
              )}
            </>
          )}
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default ManageJobsPage;
