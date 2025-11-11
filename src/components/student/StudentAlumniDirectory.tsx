import React, { useState, useMemo, useEffect } from 'react';
import { Search, Mail, AlertCircle, ArrowLeft, GraduationCap, UserPlus } from 'lucide-react';
import type { Student } from '../../types/student';
import { AlumniService } from '../../services/alumniService';
import { MentorshipService } from '../../services/mentorshipService';
import { useAuth } from '../../contexts/AuthContext';
import { SendMentorshipRequest } from '../mentorship/SendMentorshipRequest';
import LoadingSpinner from '../LoadingSpinner';

const StudentAlumniDirectory: React.FC = () => {
  const { user } = useAuth();
  const [selectedBatch, setSelectedBatch] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [alumni, setAlumni] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'batches' | 'alumni'>('batches');
  const [selectedAlumni, setSelectedAlumni] = useState<Student | null>(null);
  const [requestStatuses, setRequestStatuses] = useState<Record<string, string>>({});

  // Fetch alumni from Firebase
  useEffect(() => {
    const fetchAlumni = async () => {
      if (!user?.college || !user?.branch) {
        setError('Student college and branch information not available');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const fetchedAlumni = await AlumniService.getAlumniByCollegeAndBranch(
          user.college,
          user.branch
        );
        setAlumni(fetchedAlumni);
        
        // Fetch mentorship request statuses
        if (user?.uid) {
          const requests = await MentorshipService.getMentorshipRequestsForStudent(user.uid);
          const statusMap: Record<string, string> = {};
          requests.forEach(request => {
            statusMap[request.alumniId] = request.status;
          });
          setRequestStatuses(statusMap);
        }
      } catch (err) {
        console.error('Error fetching alumni:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch alumni');
      } finally {
        setLoading(false);
      }
    };

    fetchAlumni();
  }, [user?.college, user?.branch, user?.uid]);

  // Group alumni by batch year
  const batchGroups = useMemo(() => {
    const grouped = alumni.reduce((acc, alumnus) => {
      if (!acc[alumnus.batchYear]) {
        acc[alumnus.batchYear] = [];
      }
      acc[alumnus.batchYear].push(alumnus);
      return acc;
    }, {} as Record<number, Student[]>);

    return Object.entries(grouped)
      .map(([year, alumni]) => ({
        year: parseInt(year),
        alumni: alumni.sort((a, b) => a.firstName.localeCompare(b.firstName)),
        count: alumni.length,
        activeCount: alumni.filter(a => a.isActive).length
      }))
      .sort((a, b) => b.year - a.year);
  }, [alumni]);

  // Filter alumni for selected batch
  const filteredAlumni = useMemo(() => {
    if (!selectedBatch) return [];
    
    let filtered = alumni.filter(alumnus => alumnus.batchYear === selectedBatch);
    
    if (searchQuery) {
      filtered = filtered.filter(alumnus =>
        alumnus.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alumnus.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alumnus.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alumnus.rollNumber?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    return filtered.sort((a, b) => a.firstName.localeCompare(b.firstName));
  }, [alumni, selectedBatch, searchQuery]);

  const handleBatchClick = (batchYear: number) => {
    setSelectedBatch(batchYear);
    setViewMode('alumni');
    setSearchQuery('');
  };

  const handleBackToBatches = () => {
    setViewMode('batches');
    setSelectedBatch(null);
    setSearchQuery('');
  };

  const handleConnectClick = (alumnus: Student) => {
    setSelectedAlumni(alumnus);
  };

  const handleRequestSuccess = async () => {
    // Refresh request statuses after sending a request
    if (user?.uid) {
      try {
        const requests = await MentorshipService.getMentorshipRequestsForStudent(user.uid);
        const statusMap: Record<string, string> = {};
        requests.forEach(request => {
          statusMap[request.alumniId] = request.status;
        });
        setRequestStatuses(statusMap);
      } catch (error) {
        console.error('Error refreshing request statuses:', error);
      }
    }
  };

  const getConnectButtonContent = (alumnus: Student) => {
    const status = requestStatuses[alumnus.id];
    
    if (status === 'pending') {
      return {
        text: 'Pending',
        className: 'px-4 py-2 rounded-xl text-xs font-medium transition-all duration-200 border bg-yellow-600/20 border-yellow-500/30 text-yellow-400 cursor-default backdrop-blur-sm',
        disabled: true
      };
    } else if (status === 'accepted') {
      return {
        text: 'Connected',
        className: 'px-4 py-2 rounded-xl text-xs font-medium transition-all duration-200 border bg-green-600/20 border-green-500/30 text-green-400 cursor-default backdrop-blur-sm',
        disabled: true
      };
    } else if (status === 'rejected') {
      return {
        text: 'Declined',
        className: 'px-4 py-2 rounded-xl text-xs font-medium transition-all duration-200 border bg-red-600/20 border-red-500/30 text-red-400 cursor-default backdrop-blur-sm',
        disabled: true
      };
    } else {
      return {
        text: 'Connect',
        className: 'px-4 py-2 rounded-xl text-xs font-medium transition-all duration-200 border bg-gradient-to-r from-blue-600/80 to-blue-700/80 border-blue-500/50 text-white hover:from-blue-700 hover:to-blue-800 hover:shadow-lg hover:shadow-blue-500/25 hover:scale-105 active:scale-95 backdrop-blur-sm flex items-center gap-1.5',
        disabled: false
      };
    }
  };

  // Loading state
  if (loading) {
    return <LoadingSpinner fullScreen={false} />;
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-gradient-to-br from-red-500/20 to-red-600/20 flex items-center justify-center border border-red-500/30">
            <AlertCircle className="h-8 w-8 text-red-400" />
          </div>
          <h3 className="text-xl font-medium text-white mb-3">Error Loading Alumni</h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto leading-relaxed">{error}</p>
          {/* <div className="space-y-2 text-sm text-gray-500 mb-4">
            <p>Debug Info:</p>
            <p>College: {user?.college || 'Not set'}</p>
            <p>Branch: {user?.branch || 'Not set'}</p>
            <p>Role: {user?.role || 'Not set'}</p>
          </div> */}
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 hover:scale-105 active:scale-95"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (viewMode === 'batches') {
    return (
      <div className="space-y-6">
        {/* No Alumni Message */}
        {batchGroups.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-gray-600/20 to-gray-700/20 flex items-center justify-center border border-gray-600/30">
              <GraduationCap className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-medium text-white mb-3">No Alumni Found</h3>
            <p className="text-gray-400 mb-2 max-w-md mx-auto leading-relaxed">There are no alumni registered for your college and branch yet.</p>
            <p className="text-gray-500 text-sm">Alumni will appear here once they register on the platform.</p>
          </div>
        ) : (
          /* Batch Year Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {batchGroups.map(batch => (
              <div
                key={batch.year}
                onClick={() => handleBatchClick(batch.year)}
                className="rounded-xl p-6 border border-gray-800/50 hover:border-gray-500/30 cursor-pointer transition-all duration-300 hover:bg-black/40 hover:shadow-lg hover:shadow-gray-500/10 group"
                style={{ backgroundColor: 'rgb(30, 30, 32)' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold text-white group-hover:text-gray-300 transition-colors duration-300">Batch {batch.year}</h3>
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center border border-gray-500/30 group-hover:from-gray-500/30 group-hover:to-gray-600/30 transition-all duration-300">
                    <GraduationCap className="h-6 w-6 text-gray-400" />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Total Alumni</span>
                    <span className="text-white font-medium">{batch.count}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Alumni List View
  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={handleBackToBatches}
            className="flex items-center gap-2 px-4 py-2 text-gray-400 hover:text-white transition-all duration-200 hover:bg-gray-800/50 rounded-xl group"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform duration-200" />
            <span className="font-medium">Back to Batches</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
        <input
          type="text"
          placeholder="Search alumni by name, email, or roll number..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-black/60 backdrop-blur-md border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-400/70 focus:shadow-lg focus:shadow-blue-500/20 transition-all duration-300 hover:bg-black/80 hover:border-gray-600"
        />
      </div>

      {/* Alumni List */}
      <div className="space-y-3">
        {filteredAlumni.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-gray-600/20 to-gray-700/20 flex items-center justify-center border border-gray-600/30">
              <GraduationCap className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-medium text-white mb-3">No Alumni Found</h3>
            <p className="text-gray-400 leading-relaxed">Try adjusting your search criteria or check back later</p>
          </div>
        ) : (
          filteredAlumni.map(alumnus => (
            <div key={alumnus.id} className="rounded-xl p-6 border border-gray-800/50 hover:border-gray-500/30 transition-all duration-300 hover:bg-black/40 hover:shadow-lg hover:shadow-gray-500/10 group" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="grid grid-cols-3 items-center gap-4">
                {/* Profile and Name */}
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-500 to-gray-600 flex items-center justify-center text-white font-medium shadow-lg group-hover:shadow-xl group-hover:shadow-gray-500/30 transition-all duration-300">
                    <span className="text-sm">
                      {alumnus.firstName?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                  <div>
                    <div>
                      <h3 className="font-medium text-white group-hover:text-gray-300 transition-colors duration-300">
                        {alumnus.firstName} {alumnus.lastName}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">Alumni • Batch {alumnus.batchYear}</p>
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-center justify-center">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-full bg-gray-700/50 flex items-center justify-center group-hover:bg-gray-500/20 transition-all duration-300">
                      <Mail className="h-4 w-4 text-gray-400 group-hover:text-gray-300 transition-colors duration-300" />
                    </div>
                    <span className="text-gray-300 group-hover:text-white transition-colors duration-300">{alumnus.email}</span>
                  </div>
                </div>

                {/* Connect Button */}
                <div className="flex items-center justify-end">
                  {(() => {
                    const buttonContent = getConnectButtonContent(alumnus);
                    return (
                      <button 
                        onClick={() => !buttonContent.disabled && handleConnectClick(alumnus)}
                        disabled={buttonContent.disabled}
                        className={buttonContent.className}
                      >
                        {!buttonContent.disabled && <UserPlus className="h-3 w-3 text-white" />}
                        {buttonContent.text}
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Send Mentorship Request Modal */}
      {selectedAlumni && (
        <SendMentorshipRequest
          alumni={selectedAlumni}
          onClose={() => setSelectedAlumni(null)}
          onSuccess={handleRequestSuccess}
        />
      )}
    </div>
  );
};

export default StudentAlumniDirectory;
