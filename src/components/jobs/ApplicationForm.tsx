import React, { useState } from "react";

interface ApplicationData {
  coverLetter: string;
}

interface ApplicationFormProps {
  onSubmit: (data: ApplicationData) => void;
}

const ApplicationForm: React.FC<ApplicationFormProps> = ({ onSubmit }) => {
  const [coverLetter, setCoverLetter] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ coverLetter });
    setCoverLetter("");
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg mx-auto p-6 border border-gray-800 rounded-lg space-y-4" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <h2 className="text-2xl font-bold text-white mb-2">Apply to Job</h2>

      <div>
        <label className="block text-gray-400 text-sm mb-2">Cover Letter</label>
        <textarea
          placeholder="Tell us why you're interested in this position..."
          value={coverLetter}
          onChange={(e) => setCoverLetter(e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 focus:outline-none focus:border-gray-500 h-32 resize-none"
          required
        />
      </div>

      <button type="submit" className="w-full bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg transition-colors border border-gray-600 mt-6">
        Submit Application
      </button>
    </form>
  );
};

export default ApplicationForm;
