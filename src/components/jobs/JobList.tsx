import React from "react";
import JobCard from "./JobCard";

interface Job {
  id: string;
  title: string;
  description: string;
  type: string;
  postedBy: string;
  postedByName: string;
}

interface JobListProps {
  jobs: Job[];
  onSelectJob: (jobId: string) => void;
}

const JobList: React.FC<JobListProps> = ({ jobs, onSelectJob }) => {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {jobs.map((job) => (
        <JobCard
          key={job.id}
          title={job.title}
          description={job.description}
          type={job.type}
          postedBy={job.postedByName}
          onClick={() => onSelectJob(job.id)}
        />
      ))}
    </div>
  );
};

export default JobList;
