import { create } from "zustand";
import { db } from "@/firebase/config";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  getDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
} from "firebase/firestore";
import { notificationService } from "@/services/notificationService";

export interface Application {
  id: string;
  jobId: string;
  userId: string;
  applicantName: string;
  coverLetter: string;
  resumeUrl?: string;
  resumePublicId?: string;
  status: "Pending" | "Accepted" | "Rejected";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createdAt: Date | any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  updatedAt: Date | any;
}

interface ApplicationsState {
  applications: Application[];
  loading: boolean;
  error: string | null;
  fetchApplications: () => Promise<void>;
  fetchApplicationsByJob: (jobId: string) => Promise<Application[]>;
  addApplication: (applicationData: {
    jobId: string;
    userId: string;
    applicantName: string;
    coverLetter: string;
    resumeUrl?: string;
    resumePublicId?: string;
  }) => Promise<void>;
  updateApplicationStatus: (applicationId: string, status: "Pending" | "Accepted" | "Rejected") => Promise<void>;
}

export const useApplicationsStore = create<ApplicationsState>((set) => ({
  applications: [],
  loading: false,
  error: null,

  fetchApplications: async () => {
    set({ loading: true, error: null });
    try {
      const applicationsQuery = query(
        collection(db, "applications"),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(applicationsQuery);
      const applicationsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Application[];
      
      set({ applications: applicationsData, loading: false });
    } catch (error) {
      console.error("Error fetching applications:", error);
      set({ error: "Failed to fetch applications", loading: false });
    }
  },

  fetchApplicationsByJob: async (jobId: string) => {
    try {
      const applicationsQuery = query(
        collection(db, "applications"),
        where("jobId", "==", jobId),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(applicationsQuery);
      const applicationsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Application[];
      
      return applicationsData;
    } catch (error) {
      console.error("Error fetching applications for job:", error);
      throw error;
    }
  },

  addApplication: async (applicationData) => {
    set({ loading: true, error: null });
    try {
      const docRef = await addDoc(collection(db, "applications"), {
        ...applicationData,
        status: "Pending",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      
      set({ loading: false });

      // Get job details to send notification to job poster
      try {
        const jobDoc = await getDoc(doc(db, "jobs", applicationData.jobId));
        if (jobDoc.exists()) {
          const jobData = jobDoc.data();
          await notificationService.createJobApplicationNotification(
            jobData.postedBy,
            applicationData.userId,
            applicationData.applicantName,
            applicationData.jobId,
            jobData.title,
            docRef.id
          );
        }
      } catch (notificationError) {
        console.error("Error sending job application notification:", notificationError);
        // Don't throw - application should succeed even if notification fails
      }
    } catch (error) {
      console.error("Error adding application:", error);
      set({ error: "Failed to submit application", loading: false });
      throw error;
    }
  },

  updateApplicationStatus: async (applicationId: string, status: "Pending" | "Accepted" | "Rejected") => {
    set({ loading: true, error: null });
    try {
      // Get application and job details before updating
      const applicationDoc = await getDoc(doc(db, "applications", applicationId));
      let applicationData = null;
      let jobData = null;

      if (applicationDoc.exists()) {
        applicationData = applicationDoc.data();
        const jobDoc = await getDoc(doc(db, "jobs", applicationData.jobId));
        if (jobDoc.exists()) {
          jobData = jobDoc.data();
        }
      }

      await updateDoc(doc(db, "applications", applicationId), {
        status,
        updatedAt: serverTimestamp(),
      });
      
      // Update local state
      set((state) => ({
        applications: state.applications.map((app) =>
          app.id === applicationId ? { ...app, status } : app
        ),
        loading: false,
      }));

      // Send notification to applicant about status change
      if (applicationData && jobData && status !== "Pending") {
        try {
          if (status === "Accepted") {
            await notificationService.createJobAcceptedNotification(
              applicationData.userId,
              jobData.postedBy,
              jobData.postedByName,
              applicationData.jobId,
              jobData.title,
              applicationId
            );
          } else if (status === "Rejected") {
            await notificationService.createJobRejectedNotification(
              applicationData.userId,
              jobData.postedBy,
              jobData.postedByName,
              applicationData.jobId,
              jobData.title,
              applicationId
            );
          }
        } catch (notificationError) {
          console.error("Error sending application status notification:", notificationError);
          // Don't throw - status update should succeed even if notification fails
        }
      }
    } catch (error) {
      console.error("Error updating application status:", error);
      set({ error: "Failed to update application status", loading: false });
      throw error;
    }
  },
}));
