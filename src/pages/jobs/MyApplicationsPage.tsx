import React, { useEffect, useState } from "react";
import ApplicationCard from "../../components/jobs/ApplicationCard";
import { db } from "../../firebase/config";
import { collection, getDocs, query, where } from "firebase/firestore";
import { useAuthStore } from "../../store/useAuthStore";

const MyApplicationsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [applications, setApplications] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchApps = async () => {
      const q = query(
        collection(db, "applications"),
        where("userId", "==", user.uid)
      );
      const snap = await getDocs(q);
      setApplications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    };

    fetchApps();
  }, [user]);

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-4">My Applications</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {applications.map((app) => (
          <ApplicationCard
            key={app.id}
            applicantName={app.applicantName}
            coverLetter={app.coverLetter}
            status={app.status}
          />
        ))}
      </div>
    </div>
  );
};

export default MyApplicationsPage;
