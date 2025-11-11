import React from "react";

interface JobCardProps {
  title: string;
  description: string;
  type: string;
  postedBy: string;
  onClick?: () => void;
}

const JobCard: React.FC<JobCardProps> = ({ title, description, type, postedBy, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="rounded-lg p-6 border border-gray-800 cursor-pointer hover:bg-gray-800 transition-colors"
      style={{ backgroundColor: 'rgb(30, 30, 32)' }}
    >
      <h2 className="text-xl font-semibold text-white mb-3">{title}</h2>
      <p className="text-gray-400 text-sm mb-4 line-clamp-2">{description}</p>
      <div className="flex justify-between text-sm text-gray-500">
        <span className="px-2 py-1 bg-gray-700 rounded text-gray-300">{type}</span>
        <span className="text-gray-400">Posted by: {postedBy}</span>
      </div>
    </div>
  );
};

export default JobCard;
