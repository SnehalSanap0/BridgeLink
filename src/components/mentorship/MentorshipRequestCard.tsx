import React, { useState } from 'react';
import type { MentorshipRequest } from '../../types/mentorship';
import { MentorshipService } from '../../services/mentorshipService';

interface MentorshipRequestCardProps {
  request: MentorshipRequest;
  onRequestUpdate: () => void;
}

export const MentorshipRequestCard: React.FC<MentorshipRequestCardProps> = ({ 
  request, 
  onRequestUpdate 
}) => {
  const [isResponding, setIsResponding] = useState(false);

  const handleResponse = async (status: 'accepted' | 'rejected') => {
    setIsResponding(true);
    try {
      await MentorshipService.respondToMentorshipRequest(request.id, status);
      onRequestUpdate();
    } catch (error) {
      console.error('Error responding to request:', error);
      alert('Failed to respond to request. Please try again.');
    } finally {
      setIsResponding(false);
    }
  };

  const getStatusBadge = () => {
    const baseClasses = "px-2 py-1 rounded-full text-xs font-medium border";
    switch (request.status) {
      case 'pending':
        return `${baseClasses} bg-yellow-900/50 text-yellow-300 border-yellow-700`;
      case 'accepted':
        return `${baseClasses} bg-green-900/50 text-green-300 border-green-700`;
      case 'rejected':
        return `${baseClasses} bg-red-900/50 text-red-300 border-red-700`;
      default:
        return `${baseClasses} bg-gray-700 text-gray-300 border-gray-600`;
    }
  };

  return (
    <div className="rounded-lg shadow-md p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">
            {request.studentName}
          </h3>
          <p className="text-sm text-gray-400">
            {request.studentBranch} • Batch {request.studentBatchYear}
          </p>
          <p className="text-sm text-gray-400">{request.studentEmail}</p>
        </div>
        <span className={getStatusBadge()}>
          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
        </span>
      </div>

      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-300 mb-2">Message:</h4>
        <p className="text-gray-300 text-sm bg-gray-700 border border-gray-600 p-3 rounded-md">
          {request.message}
        </p>
      </div>

      <div className="flex justify-between items-center text-xs text-gray-400 mb-4">
        <span>Requested: {new Date(request.createdAt).toLocaleDateString()}</span>
        {request.respondedAt && (
          <span>Responded: {new Date(request.respondedAt).toLocaleDateString()}</span>
        )}
      </div>

      {request.status === 'pending' && (
        <div className="flex gap-3">
          <button
            onClick={() => handleResponse('accepted')}
            disabled={isResponding}
            className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isResponding ? 'Processing...' : 'Accept'}
          </button>
          <button
            onClick={() => handleResponse('rejected')}
            disabled={isResponding}
            className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isResponding ? 'Processing...' : 'Reject'}
          </button>
        </div>
      )}

      {request.status === 'accepted' && (
        <div className="bg-green-900/50 border border-green-700 rounded-md p-3">
          <p className="text-green-300 text-sm font-medium">
            ✓ Mentorship accepted! You can now chat with {request.studentName}.
          </p>
        </div>
      )}

      {request.status === 'rejected' && (
        <div className="bg-red-900/50 border border-red-700 rounded-md p-3">
          <p className="text-red-300 text-sm font-medium">
            Request declined
          </p>
        </div>
      )}
    </div>
  );
};
