import React, { useState } from "react";

interface JobData {
  title: string;
  description: string;
  type: string;
}

interface JobFormProps {
  onSubmit: (data: JobData) => void;
}

const JobForm: React.FC<JobFormProps> = ({ onSubmit }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("full-time");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ title, description, type });
    setTitle("");
    setDescription("");
    setType("full-time");
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-lg mx-auto p-6 border border-gray-800 rounded-lg space-y-4" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <h2 className="text-2xl font-bold text-white mb-2">Post a Job</h2>

      <div>
        <label className="block text-gray-400 text-sm mb-2">Job Title</label>
        <input
          type="text"
          placeholder="Enter job title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 focus:outline-none focus:border-gray-500"
          required
        />
      </div>

      <div>
        <label className="block text-gray-400 text-sm mb-2">Job Description</label>
        <textarea
          placeholder="Enter job description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-400 focus:outline-none focus:border-gray-500 h-24 resize-none"
          required
        />
      </div>

      <div>
        <label className="block text-gray-400 text-sm mb-2">Job Type</label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="w-full bg-gray-700 border border-gray-600 rounded-lg p-3 text-white focus:outline-none focus:border-gray-500"
        >
          <option value="full-time">Full-time</option>
          <option value="part-time">Part-time</option>
          <option value="internship">Internship</option>
        </select>
      </div>

      <button type="submit" className="w-full bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg transition-colors border border-gray-600 mt-6">
        Post Job
      </button>
    </form>
  );
};

export default JobForm;
