import React from "react";

interface ApplicationCardProps {
  applicantName: string;
  coverLetter: string;
  status: string;
}

const ApplicationCard: React.FC<ApplicationCardProps> = ({ applicantName, coverLetter, status }) => {
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'accepted':
        return 'bg-gray-700 text-gray-300 border border-gray-600';
      case 'rejected':
        return 'bg-gray-700 text-gray-300 border border-gray-600';
      case 'pending':
        return 'bg-gray-700 text-gray-300 border border-gray-600';
      default:
        return 'bg-gray-700 text-gray-300 border border-gray-600';
    }
  };

  return (
    <div className="border border-gray-800 rounded-lg p-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-lg text-white">{applicantName}</h3>
        <span className={`px-3 py-1 text-sm rounded-full ${getStatusColor(status)}`}>
          {status}
        </span>
      </div>
      <p className="text-gray-400 text-sm line-clamp-3 leading-relaxed">{coverLetter}</p>
    </div>
  );
};

export default ApplicationCard;
