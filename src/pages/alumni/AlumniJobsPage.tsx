import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Eye, Users, MessageCircle, Trash2, Search } from 'lucide-react';
import { alumniSidebarItems } from '../../constants/sidebarItems';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';
import JobCard from '../../components/jobs/JobCard';
import JobForm from '../../components/jobs/JobForm';
import JobDetail from '../../components/jobs/JobDetail';
import { useJobsStore } from '../../store/useJobsStore';
import { useApplicationsStore } from '../../store/useApplicationsStore';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuthStore } from '@/store/useAuthStore';

const AlumniJobsPage: React.FC = () => {
  const { user } = useAuthStore();
  const { jobs, loading, fetchJobs, addJob, deleteJob } = useJobsStore();
  const { addApplication } = useApplicationsStore();

  const handleDeleteJob = async (jobId: string) => {
    if (window.confirm('Are you sure you want to delete this job posting?')) {
      try {
        await deleteJob(jobId);
        alert('Job deleted successfully!');
      } catch (error) {
        console.error('Error deleting job:', error);
        alert('Failed to delete job!');
      }
    }
  };
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [activeView, setActiveView] = useState<'main' | 'browse' | 'post' | 'detail' | 'manage'>('main');
  const [selectedJob, setSelectedJob] = useState<{
    id: string;
    title: string;
    description: string;
    type: string;
    postedBy: string;
    postedByEmail?: string;
    company?: string;
    location?: string;
  } | null>(null);
  
  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const sidebarItems = alumniSidebarItems.map(item => 
    item.href === '/alumni/jobs' ? { ...item, isActive: true } : item
  );

  // Filter jobs posted by current alumni
  const myJobs = jobs.filter(job => job.postedBy === user?.uid);

  const handleJobSubmit = async (data: { title: string; description: string; type: string }) => {
    if (!user) {
      alert('You must be logged in to post a job!');
      return;
    }

    try {
      await addJob({
        ...data,
        type: data.type as 'Full-time' | 'Part-time' | 'Internship',
        postedBy: user.uid,
        postedByName: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : 'Unknown User',
        postedByEmail: user.email || '',
        college: user.college || '',
        branch: user.branch || '',
        role: user.role || '',
      });
      alert('Job posted successfully!');
      setActiveView('main');
    } catch (error) {
      console.error('Error posting job:', error);
      alert('Failed to post job!');
    }
  };

  const handleSelectJob = (jobId: string) => {
    const job = jobs.find(j => j.id === jobId);
    if (job) {
      setSelectedJob({
        id: job.id,
        title: job.title,
        description: job.description,
        type: job.type,
        postedBy: job.postedByName,
        postedByEmail: job.postedByEmail,
      });
      setActiveView('detail');
    }
  };

  const handleApply = async () => {
    if (!user || !selectedJob) {
      alert('You must be logged in to apply for jobs!');
      return;
    }

    const coverLetter = prompt('Please enter a brief cover letter:');
    if (!coverLetter) {
      return;
    }

    try {
      await addApplication({
        jobId: selectedJob.id,
        userId: user.uid,
        applicantName: (user.firstName && user.lastName) ? `${user.firstName} ${user.lastName}` : user.email || 'Anonymous',
        coverLetter: coverLetter.trim()
      });
      alert('Application submitted successfully!');
      setActiveView('browse');
    } catch (error) {
      console.error('Error submitting application:', error);
      alert('Failed to submit application. Please try again.');
    }
  };

  const renderMainView = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Post Job Option */}
        <div 
          className="rounded-lg p-6 border border-gray-800 cursor-pointer hover:bg-gray-800 transition-colors"
          style={{ backgroundColor: 'rgb(30, 30, 32)' }}
          onClick={() => setActiveView('post')}
        >
          <div className="flex items-center mb-4">
            <div className="p-3 rounded-full bg-gray-700 mr-4">
              <Plus className="w-6 h-6 text-gray-400" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-white">Post a Job</h3>
              <p className="text-gray-400 text-sm">Share opportunities with the community</p>
            </div>
          </div>
          <p className="text-gray-400 text-sm mb-4">
            Help students and fellow alumni by posting job openings from your company or network.
          </p>
          <div className="flex items-center text-gray-300">
            <span className="text-sm">Create new posting</span>
            <Plus className="w-4 h-4 ml-2" />
          </div>
        </div>

        {/* Browse Jobs Option */}
        <div 
          onClick={() => setActiveView('browse')}
          className="rounded-lg p-6 border border-gray-800 cursor-pointer hover:bg-gray-800 transition-colors"
          style={{ backgroundColor: 'rgb(30, 30, 32)' }}
        >
          <div className="flex items-center mb-4">
            <div className="p-3 rounded-full bg-gray-700 mr-4">
              <Search className="w-6 h-6 text-gray-400" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-white">Browse Jobs</h3>
              <p className="text-gray-400 text-sm">Explore available opportunities</p>
            </div>
          </div>
          <p className="text-gray-400 text-sm mb-4">
            Discover job opportunities posted by other alumni and companies in the network.
          </p>
          <div className="flex items-center text-gray-300">
            <span className="text-sm">View all jobs</span>
            <Eye className="w-4 h-4 ml-2" />
          </div>
        </div>

        {/* Manage Jobs Option */}
        <div
          onClick={() => setActiveView('manage')}
          className="rounded-lg p-6 border border-gray-800 cursor-pointer hover:bg-gray-800 transition-colors"
          style={{ backgroundColor: 'rgb(30, 30, 32)' }}
        >
          <div className="flex items-center mb-4">
            <div className="p-3 rounded-full bg-gray-700 mr-4">
              <Users className="w-6 h-6 text-gray-400" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-white">View Applicants</h3>
              <p className="text-gray-400 text-sm">Manage your job applications</p>
            </div>
          </div>
          <p className="text-gray-400 text-sm mb-4">
            View and manage applications received for your posted jobs.
          </p>
          <div className="flex items-center text-gray-300">
            <span className="text-sm">Manage {myJobs.length} posted jobs</span>
            <Users className="w-4 h-4 ml-2" />
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-gray-700">
              <Briefcase className="w-6 h-6 text-gray-400" />
            </div>
            <div className="ml-4">
              <p className="text-gray-400 text-sm">Total Jobs</p>
              <p className="text-2xl font-bold text-white">{jobs.length}</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-gray-700">
              <Users className="w-6 h-6 text-gray-400" />
            </div>
            <div className="ml-4">
              <p className="text-gray-400 text-sm">Active Recruiters</p>
              <p className="text-2xl font-bold text-white">12</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-gray-700">
              <MessageCircle className="w-6 h-6 text-gray-400" />
            </div>
            <div className="ml-4">
              <p className="text-gray-400 text-sm">Applications</p>
              <p className="text-2xl font-bold text-white">45</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeView) {
      case 'browse':
        return (
          <div>
            <button
              onClick={() => setActiveView('main')}
              className="mb-6 text-gray-400 hover:text-white transition-colors"
            >
              ← Back to Jobs
            </button>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <JobCard
                  key={job.id}
                  title={job.title}
                  description={job.description}
                  type={job.type}
                  postedBy={job.postedByName}
                  onClick={() => handleSelectJob(job.id)}
                />
              ))}
            </div>
          </div>
        );
      
      case 'manage':
        return (
          <div>
            <button
              onClick={() => setActiveView('main')}
              className="mb-6 text-gray-400 hover:text-white transition-colors"
            >
              ← Back to Jobs
            </button>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white mb-2">My Posted Jobs</h2>
              <p className="text-gray-400">Manage applications for your job postings</p>
            </div>
            {myJobs.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {myJobs.map((job) => (
                  <div key={job.id} className="relative group">
                    <JobCard
                      title={job.title}
                      description={job.description}
                      type={job.type}
                      postedBy={job.postedByName}
                      onClick={() => window.location.href = `/alumni/applicants?jobId=${job.id}&jobTitle=${encodeURIComponent(job.title)}`}
                    />
                    <div className="absolute top-2 right-2 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => window.location.href = `/alumni/applicants?jobId=${job.id}&jobTitle=${encodeURIComponent(job.title)}`}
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
            ) : (
              <div className="text-center py-12">
                <Briefcase className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 text-lg">No jobs posted yet</p>
                <p className="text-gray-500 text-sm mb-6">Start by posting your first job opportunity.</p>
                <button
                  onClick={() => setActiveView('post')}
                  className="bg-blue-700 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition-colors"
                >
                  Post a Job
                </button>
              </div>
            )}
          </div>
        );
      
      case 'post':
        return (
          <div>
            <button
              onClick={() => setActiveView('main')}
              className="mb-6 text-gray-400 hover:text-white transition-colors"
            >
              ← Back to Jobs
            </button>
            <JobForm onSubmit={handleJobSubmit} />
          </div>
        );
      
      case 'detail':
        return (
          <div>
            <button
              onClick={() => setActiveView('browse')}
              className="mb-6 text-gray-400 hover:text-white transition-colors"
            >
              ← Back to Jobs
            </button>
            {selectedJob && (
              <JobDetail job={selectedJob} onApply={handleApply} />
            )}
          </div>
        );
      
      default:
        return renderMainView();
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
          subtitle={
            activeView === 'main' ? 'Job opportunities and postings' :
            activeView === 'browse' ? 'Browse available positions' :
            activeView === 'post' ? 'Create a new job posting' :
            activeView === 'manage' ? 'Manage your job applications' :
            'Job details'
          }
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {loading ? (
            <LoadingSpinner fullScreen={false} />
          ) : (
            renderContent()
          )}
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default AlumniJobsPage;
