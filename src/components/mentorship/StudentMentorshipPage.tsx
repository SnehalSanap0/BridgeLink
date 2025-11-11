import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { AlumniService } from '../../services/alumniService';
import { MentorshipService } from '../../services/mentorshipService';
import type { Student } from '../../types/student';
import type { MentorshipRequest } from '../../types/mentorship';
import { SendMentorshipRequest } from './SendMentorshipRequest';
import AIMatchedMentors from './AIMatchedMentors';
import LoadingSpinner from '../LoadingSpinner';

export const StudentMentorshipPage: React.FC = () => {
  const { user } = useAuth();
  const [alumni, setAlumni] = useState<Student[]>([]);
  const [myRequests, setMyRequests] = useState<MentorshipRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAlumni, setSelectedAlumni] = useState<Student | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [batchFilter, setBatchFilter] = useState<number | ''>('');

  const loadData = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const [alumniData, requestsData] = await Promise.all([
        AlumniService.getAlumniByCollegeAndBranch(user.college, user.branch),
        MentorshipService.getMentorshipRequestsForStudent(user.uid)
      ]);
      
      setAlumni(alumniData);
      setMyRequests(requestsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user && user.role === 'student') {
      loadData();
    }
  }, [user, loadData]);

  const getRequestStatus = (alumniId: string) => {
    const request = myRequests.find(req => req.alumniId === alumniId);
    return request?.status;
  };

  const filteredAlumni = alumni.filter(alumnus => {
    const matchesSearch = !searchQuery || 
      `${alumnus.firstName} ${alumnus.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alumnus.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesBatch = !batchFilter || alumnus.batchYear === batchFilter;
    
    return matchesSearch && matchesBatch;
  });

  const availableBatchYears = [...new Set(alumni.map(a => a.batchYear))].sort((a, b) => b - a);

  const getStatusBadge = (status?: string) => {
    if (!status) return null;
    
    const baseClasses = "px-2 py-1 rounded-full text-xs font-medium border";
    switch (status) {
      case 'pending':
        return <span className={`${baseClasses} bg-yellow-900/50 text-yellow-300 border-yellow-700`}>Pending</span>;
      case 'accepted':
        return <span className={`${baseClasses} bg-green-900/50 text-green-300 border-green-700`}>Accepted</span>;
      case 'rejected':
        return <span className={`${baseClasses} bg-red-900/50 text-red-300 border-red-700`}>Declined</span>;
      default:
        return null;
    }
  };

  if (!user || user.role !== 'student') {
    return (
      <div className="text-center py-8">
        <p className="text-gray-400">This page is only available for students.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner />
      </div>
    );
  }

  const handleSelectAIMatchedMentor = (mentorId: string) => {
    const mentor = alumni.find(a => a.id === mentorId);
    if (mentor) {
      setSelectedAlumni(mentor);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">{/* Removed padding since it's handled by DashboardContent */}
      
      {/* AI-Matched Mentors Section */}
      <div className="mb-8">
        {/* <h2 className="text-xl font-semibold mb-4">AI-Powered Mentor Matching</h2> */}
        <AIMatchedMentors onSelectMentor={handleSelectAIMatchedMentor} />
      </div>

      <h2 className="text-xl font-semibold mb-4">Browse All Mentors</h2>
      
      {/* Filters */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search alumni by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent"
          />
        </div>
        <div>
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value ? parseInt(e.target.value) : '')}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent"
          >
            <option value="">All Batch Years</option>
            {availableBatchYears.map(year => (
              <option key={year} value={year}>Batch {year}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Alumni Grid */}
      {filteredAlumni.length === 0 ? (
        <div className="text-center py-12 rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
          <div className="text-gray-400 text-4xl mb-4">👥</div>
          <h3 className="text-lg font-medium text-white mb-2">No alumni found</h3>
          <p className="text-gray-400">
            {searchQuery || batchFilter 
              ? 'Try adjusting your search filters.'
              : 'No alumni are registered in your branch yet.'
            }
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAlumni.map((alumnus) => {
            const requestStatus = getRequestStatus(alumnus.id);
            
            return (
              <div key={alumnus.id} className="rounded-lg shadow border border-gray-800 p-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-gray-900/50 border border-gray-700 rounded-full flex items-center justify-center">
                    <span className="text-gray-400 font-semibold text-lg">
                      {alumnus.firstName[0]}{alumnus.lastName[0]}
                    </span>
                  </div>
                  {getStatusBadge(requestStatus)}
                </div>
                
                <h3 className="text-lg font-semibold text-white mb-1">
                  {alumnus.firstName} {alumnus.lastName}
                </h3>
                <p className="text-sm text-gray-400 mb-2">
                  {alumnus.branch} • Batch {alumnus.batchYear}
                </p>
                <p className="text-sm text-gray-400 mb-4">{alumnus.email}</p>
                
                <div className="flex items-center justify-between text-xs text-gray-400 mb-4">
                  <span>Joined: {new Date(alumnus.joinedDate).toLocaleDateString()}</span>
                  {alumnus.isActive && (
                    <span className="text-green-400">● Active</span>
                  )}
                </div>
                
                {!requestStatus ? (
                  <button
                    onClick={() => setSelectedAlumni(alumnus)}
                    className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 transition-colors"
                  >
                    Request Mentorship
                  </button>
                ) : requestStatus === 'accepted' ? (
                  <button
                    className="w-full bg-green-600 text-white py-2 px-4 rounded-md cursor-default"
                  >
                    ✓ Mentor Connected
                  </button>
                ) : requestStatus === 'pending' ? (
                  <button
                    className="w-full bg-yellow-900/50 text-yellow-300 border border-yellow-700 py-2 px-4 rounded-md cursor-default"
                  >
                    Request Sent
                  </button>
                ) : (
                  <button
                    className="w-full bg-gray-700 text-gray-400 border border-gray-600 py-2 px-4 rounded-md cursor-default"
                  >
                    Request Declined
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Send Request Modal */}
      {selectedAlumni && (
        <SendMentorshipRequest
          alumni={selectedAlumni}
          onClose={() => setSelectedAlumni(null)}
          onSuccess={loadData}
        />
      )}
    </div>
  );
};
