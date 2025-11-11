import React, { useState } from "react";
import FileUpload from '../common/FileUpload';

interface JobDetailProps {
  job: {
    title: string;
    description: string;
    type: string;
    postedBy: string;
  };
  onApply: (data: {
    coverLetter: string;
    resumeUrl?: string;
    resumePublicId?: string;
  }) => void;
  loading?: boolean;
}

const JobDetail: React.FC<JobDetailProps> = ({ job, onApply, loading = false }) => {
  const [showApplicationForm, setShowApplicationForm] = useState(false);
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

    onApply({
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

  return (
    <div className="max-w-2xl mx-auto p-6 border border-gray-800 rounded-lg" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <h1 className="text-3xl font-bold mb-4 text-white">{job.title}</h1>
      <p className="text-gray-400 mb-6 leading-relaxed">{job.description}</p>
      <div className="flex justify-between mb-6 text-sm">
        <span className="px-3 py-1 bg-gray-700 rounded text-gray-300">{job.type}</span>
        <span className="text-gray-500">By: {job.postedBy}</span>
      </div>

      {!showApplicationForm ? (
        <button
          onClick={() => setShowApplicationForm(true)}
          className="w-full bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg transition-colors border border-gray-600"
        >
          Apply for Position
        </button>
      ) : (
        <div className="border-t border-gray-700 pt-6">
          <h2 className="text-xl font-bold text-white mb-4">Apply for {job.title}</h2>
          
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
                className="w-full border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 focus:outline-none focus:border-gray-500 resize-none"
                style={{ backgroundColor: 'rgb(30, 30, 32)' }}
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
                Resume (Optional)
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
                Upload your resume in PDF format only (max 5MB)
              </p>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => {
                  setShowApplicationForm(false);
                  setCoverLetter('');
                  setResumeFile(null);
                }}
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
      )}
    </div>
  );
};

export default JobDetail;
