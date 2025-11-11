import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { MentorshipService } from '../../services/mentorshipService';
import { MentorshipRequestCard } from './MentorshipRequestCard';
import type { MentorshipRequest, MentorshipStats } from '../../types/mentorship';
import LoadingSpinner from '../LoadingSpinner';

export const MentorshipDashboard: React.FC = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<MentorshipRequest[]>([]);
  const [stats, setStats] = useState<MentorshipStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pending' | 'all'>('pending');

  const loadData = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const [requestsData, statsData] = await Promise.all([
        MentorshipService.getMentorshipRequestsForAlumni(user.uid),
        MentorshipService.getMentorshipStats(user.uid, 'alumni')
      ]);
      
      setRequests(requestsData);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading mentorship data:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user && user.role === 'alumni') {
      loadData();
    }
  }, [user, loadData]);

  const filteredRequests = requests.filter(request => {
    if (activeTab === 'pending') {
      return request.status === 'pending';
    }
    return true;
  });

  if (!user || user.role !== 'alumni') {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">This dashboard is only available for alumni.</p>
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

  return (
    <div className="max-w-6xl mx-auto">{/* Removed padding since it's handled by DashboardContent */}

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="rounded-lg shadow p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
            <div className="text-2xl font-bold text-blue-400">{stats.totalRequests}</div>
            <div className="text-sm text-gray-400">Total Requests</div>
          </div>
          <div className="rounded-lg shadow p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
            <div className="text-2xl font-bold text-yellow-400">{stats.pendingRequests}</div>
            <div className="text-sm text-gray-400">Pending</div>
          </div>
          <div className="rounded-lg shadow p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
            <div className="text-2xl font-bold text-green-400">{stats.acceptedRequests}</div>
            <div className="text-sm text-gray-400">Accepted</div>
          </div>
          <div className="rounded-lg shadow p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
            <div className="text-2xl font-bold text-purple-400">{stats.activeMentorships}</div>
            <div className="text-sm text-gray-400">Active Mentorships</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-800">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('pending')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'pending'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-600'
              }`}
            >
              Pending Requests
              {stats && stats.pendingRequests > 0 && (
                <span className="ml-2 bg-blue-900/50 text-blue-400 py-0.5 px-2 rounded-full text-xs border border-blue-700">
                  {stats.pendingRequests}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'all'
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-600'
              }`}
            >
              All Requests
            </button>
          </nav>
        </div>
      </div>

      {/* Requests List */}
      <div className="space-y-6">
        {filteredRequests.length === 0 ? (
          <div className="text-center py-12 rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
            <div className="text-gray-400 text-4xl mb-4">📋</div>
            <h3 className="text-lg font-medium text-white mb-2">
              {activeTab === 'pending' ? 'No pending requests' : 'No requests yet'}
            </h3>
            <p className="text-gray-400">
              {activeTab === 'pending' 
                ? 'You have no pending mentorship requests at the moment.'
                : 'Students haven\'t sent you any mentorship requests yet.'
              }
            </p>
          </div>
        ) : (
          filteredRequests.map((request) => (
            <MentorshipRequestCard
              key={request.id}
              request={request}
              onRequestUpdate={loadData}
            />
          ))
        )}
      </div>
    </div>
  );
};
