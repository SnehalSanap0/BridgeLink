import React, { useState } from 'react';
import { X } from 'lucide-react';
import FileUpload from '../common/FileUpload';

interface JobApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    coverLetter: string;
    resumeUrl?: string;
    resumePublicId?: string;
  }) => void;
  jobTitle: string;
  loading?: boolean;
}

const JobApplicationModal: React.FC<JobApplicationModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  jobTitle,
  loading = false
}) => {
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState<{
    url: string;
    publicId: string;
    originalName?: string;
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!coverLetter.trim()) {
      alert('Please enter a cover letter');
      return;
    }

    onSubmit({
      coverLetter: coverLetter.trim(),
      resumeUrl: resumeFile?.url,
      resumePublicId: resumeFile?.publicId
    });
  };

  const handleFileUpload = (url: string, publicId: string) => {
    setResumeFile({ url, publicId });
  };

  const handleFileRemove = () => {
    setResumeFile(null);
  };

  const handleClose = () => {
    if (!loading) {
      setCoverLetter('');
      setResumeFile(null);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">
              Apply for {jobTitle}
            </h2>
            <button
              onClick={handleClose}
              disabled={loading}
              className="text-gray-400 hover:text-white transition-colors disabled:opacity-50"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Cover Letter */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Cover Letter *
              </label>
              <textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Tell us why you're interested in this position and what makes you a great fit..."
                className="w-full bg-gray-800 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 focus:outline-none focus:border-gray-500 resize-none"
                rows={6}
                required
                disabled={loading}
              />
              <p className="text-gray-500 text-sm mt-1">
                Minimum 50 characters required
              </p>
            </div>

            {/* Resume Upload */}
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Resume/CV
              </label>
              <FileUpload
                onFileUpload={handleFileUpload}
                onFileRemove={handleFileRemove}
                uploadedFile={resumeFile}
                disabled={loading}
                pdfOnly={true}
                maxFileSize={5}
              />
              <p className="text-gray-500 text-sm mt-1">
                Optional: Upload your resume in PDF format only (max 5MB)
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-4 border-t border-gray-700">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="px-6 py-2 text-gray-300 hover:text-white transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || coverLetter.trim().length < 50}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default JobApplicationModal;
