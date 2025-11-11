import React, { useState } from 'react';
import { X, Flag, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { socialService } from '../../services/socialService';
import type { ReportReason } from '../../types/social';

interface ReportModalProps {
  targetType: 'post' | 'comment';
  targetId: string;
  parentPostId?: string;
  onClose: () => void;
  onReported: () => void;
}

const ReportModal: React.FC<ReportModalProps> = ({
  targetType,
  targetId,
  parentPostId,
  onClose,
  onReported
}) => {
  const { user } = useAuth();
  const [selectedReason, setSelectedReason] = useState<ReportReason | ''>('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reportReasons: { value: ReportReason; label: string; description: string }[] = [
    {
      value: 'inappropriate_content',
      label: 'Inappropriate Content',
      description: 'Content that is offensive, vulgar, or inappropriate'
    },
    {
      value: 'spam',
      label: 'Spam',
      description: 'Repetitive, unwanted, or promotional content'
    },
    {
      value: 'harassment',
      label: 'Harassment or Bullying',
      description: 'Content that targets or harasses individuals'
    },
    {
      value: 'false_information',
      label: 'False Information',
      description: 'Misleading or false information'
    },
    {
      value: 'copyright_violation',
      label: 'Copyright Violation',
      description: 'Unauthorized use of copyrighted material'
    },
    {
      value: 'other',
      label: 'Other',
      description: 'Other reason not listed above'
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedReason || !user) {
      setError('Please select a reason for reporting');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await socialService.reportContent(
        {
          targetType,
          targetId,
          parentPostId,
          reason: selectedReason as ReportReason,
          description: description.trim()
        },
        {
          id: user.uid,
          name: `${user.firstName} ${user.lastName}`
        }
      );

      onReported();
    } catch (error) {
      console.error('Error reporting content:', error);
      setError('Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto border border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center space-x-2">
            <Flag className="text-yellow-400" size={20} />
            <h2 className="text-white text-lg font-semibold">
              Report {targetType === 'post' ? 'Post' : 'Comment'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-6">
            <div className="flex items-start space-x-3 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
              <AlertTriangle className="text-yellow-400 mt-0.5" size={16} />
              <div>
                <p className="text-yellow-400 text-sm font-medium">
                  Help us keep BridgeLink safe
                </p>
                <p className="text-gray-300 text-sm mt-1">
                  Reports are reviewed by our moderation team. False reports may result in account restrictions.
                </p>
              </div>
            </div>
          </div>

          {/* Reason Selection */}
          <div className="mb-6">
            <label className="block text-white text-sm font-medium mb-3">
              Why are you reporting this {targetType}?
            </label>
            <div className="space-y-2">
              {reportReasons.map((reason) => (
                <label
                  key={reason.value}
                  className={`block p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedReason === reason.value
                      ? 'border-gray-500'
                      : 'border-gray-600 hover:border-gray-500'
                  }`}
                  style={{ backgroundColor: selectedReason === reason.value ? 'rgb(40, 40, 42)' : 'transparent' }}
                >
                  <div className="flex items-start space-x-3">
                    <input
                      type="radio"
                      name="reason"
                      value={reason.value}
                      checked={selectedReason === reason.value}
                      onChange={(e) => setSelectedReason(e.target.value as ReportReason)}
                      className="mt-1"
                    />
                    <div>
                      <p className="text-white text-sm font-medium">
                        {reason.label}
                      </p>
                      <p className="text-gray-400 text-xs mt-1">
                        {reason.description}
                      </p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Additional Details */}
          <div className="mb-6">
            <label className="block text-white text-sm font-medium mb-2">
              Additional details (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide any additional context that might help our moderation team..."
              className="w-full text-white rounded-lg p-3 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-700"
              style={{ backgroundColor: 'rgb(30, 30, 32)' }}
              rows={3}
              maxLength={500}
            />
            <div className="text-right text-gray-400 text-xs mt-1">
              {description.length}/500
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedReason || isSubmitting}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportModal;
