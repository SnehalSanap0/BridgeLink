import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { MentorshipService } from '../../services/mentorshipService';
import type { Student } from '../../types/student';

interface SendMentorshipRequestProps {
  alumni: Student;
  onClose: () => void;
  onSuccess: () => void;
}

export const SendMentorshipRequest: React.FC<SendMentorshipRequestProps> = ({
  alumni,
  onClose,
  onSuccess
}) => {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !message.trim()) {
      setError('Please enter a message');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // Check if request already exists
      const existingRequest = await MentorshipService.checkExistingRequest(user.uid, alumni.id);
      if (existingRequest) {
        setError('You have already sent a mentorship request to this alumni');
        setIsSubmitting(false);
        return;
      }

      await MentorshipService.createMentorshipRequest(
        user.uid,
        user,
        alumni,
        { alumniId: alumni.id, message: message.trim() }
      );

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error sending mentorship request:', error);
      setError('Failed to send mentorship request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="rounded-lg max-w-md w-full p-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-white">
            Send Mentorship Request
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-300 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4 p-4 border border-gray-600 rounded-lg" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
          <h3 className="font-medium text-white">{alumni.firstName} {alumni.lastName}</h3>
          <p className="text-sm text-gray-400">{alumni.branch} • Batch {alumni.batchYear}</p>
          <p className="text-sm text-gray-400">{alumni.email}</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-2">
              Why would you like this alumni as your mentor? *
            </label>
            <textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Introduce yourself and explain why you're interested in mentorship from this alumni..."
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent"
              rows={4}
              required
            />
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded-md">
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-600 text-gray-300 rounded-md hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !message.trim()}
              className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
