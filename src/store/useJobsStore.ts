import { create } from "zustand";
import { db } from "@/firebase/config";
import {
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
  Timestamp,
} from "firebase/firestore";
import { notificationService } from "@/services/notificationService";

export interface Job {
  id: string;
  title: string;
  description: string;
  type: "Full-time" | "Part-time" | "Internship";
  postedBy: string;
  postedByName: string;
  postedByEmail: string;
  college: string;
  branch: string;
  role: string;
  createdAt: Date | Timestamp;
}

interface JobsState {
  jobs: Job[];
  loading: boolean;
  error: string | null;
  fetchJobs: () => Promise<void>;
  addJob: (jobData: {
    title: string;
    description: string;
    type: "Full-time" | "Part-time" | "Internship";
    postedBy: string;
    postedByName: string;
    postedByEmail: string;
    college: string;
    branch: string;
    role: string;
  }) => Promise<void>;
  deleteJob: (jobId: string) => Promise<void>;
}

export const useJobsStore = create<JobsState>((set) => ({
  jobs: [],
  loading: false,
  error: null,

  fetchJobs: async () => {
    set({ loading: true, error: null });
    try {
      const jobsQuery = query(
        collection(db, "jobs"),
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(jobsQuery);
      const jobsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Job[];
      
      set({ jobs: jobsData, loading: false });
    } catch (error) {
      console.error("Error fetching jobs:", error);
      set({ error: "Failed to fetch jobs", loading: false });
    }
  },

  addJob: async (jobData) => {
    set({ loading: true, error: null });
    try {
      const docRef = await addDoc(collection(db, "jobs"), {
        ...jobData,
        createdAt: serverTimestamp(),
      });
      
      // Add the new job to local state
      const newJob: Job = {
        id: docRef.id,
        ...jobData,
        createdAt: new Date(),
      };
      
      set((state) => ({
        jobs: [newJob, ...state.jobs],
        loading: false,
      }));

      // Send notifications to students in the same college and branch
      try {
        await notificationService.createJobCreatedNotification(
          docRef.id,
          jobData.title,
          jobData.postedBy,
          jobData.postedByName,
          jobData.college,
          jobData.branch
        );
      } catch (notificationError) {
        console.error("Error sending job creation notifications:", notificationError);
        // Don't throw - job creation should succeed even if notifications fail
      }
    } catch (error) {
      console.error("Error adding job:", error);
      set({ error: "Failed to add job", loading: false });
      throw error;
    }
  },

  deleteJob: async (jobId: string) => {
    set({ loading: true, error: null });
    try {
      await deleteDoc(doc(db, "jobs", jobId));
      
      // Remove the job from local state
      set((state) => ({
        jobs: state.jobs.filter((job) => job.id !== jobId),
        loading: false,
      }));
    } catch (error) {
      console.error("Error deleting job:", error);
      set({ error: "Failed to delete job", loading: false });
      throw error;
    }
  },
}));
