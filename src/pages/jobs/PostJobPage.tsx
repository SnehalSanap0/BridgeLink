import React, { useState } from "react";
import JobForm from "../../components/jobs/JobForm";
import { db } from "../../firebase/config";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuthStore } from "@/store/useAuthStore";
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent,
  type SidebarItem 
} from '../../components/layout';
import { BarChart3, GraduationCap, MessageCircle, BookOpen, Calendar, Volleyball, Settings } from 'lucide-react';

const PostJobPage: React.FC = () => {
  const { user } = useAuthStore();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const sidebarItems: SidebarItem[] = [
    { icon: BarChart3, label: 'Dashboard', href: '/student/dashboard' },
    { icon: GraduationCap, label: 'Alumni Directory', href: '/student/alumni' },
    { icon: MessageCircle, label: 'Mentorships' },
    { icon: BookOpen, label: 'Resources' },
    { icon: Calendar, label: 'Events' },
    { icon: Volleyball, label: 'Jobs', isActive: true },
    { icon: Settings, label: 'Settings' }
  ];

  const handleJobSubmit = async (data: { title: string; description: string; type: string }) => {
    console.log('Full user object:', user);
    console.log('User exists:', !!user);
    console.log('User uid:', user?.uid);
    
    if (!user) {
      alert("You must be logged in to post a job!");
      return;
    }

    if (!user.uid) {
      alert("User authentication incomplete. Please refresh and try again.");
      return;
    }

    try {
      const jobData = {
        ...data,
        postedBy: user.uid,
        postedByName: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : 'Unknown User',
        postedByEmail: user.email || '',
        college: user.college || '',
        branch: user.branch || '',
        role: user.role || '',
        createdAt: serverTimestamp(),
      };
      
      console.log('Job data being posted:', jobData);
      
      await addDoc(collection(db, "jobs"), jobData);
      alert("Job posted successfully!");
    } catch (error) {
      console.error("Error posting job:", error);
      alert("Failed to post job!");
    }
  };

  return (
    <DashboardLayout>
      <DashboardSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        items={sidebarItems}
      />
      <DashboardMainContent>
        <DashboardHeader
          title="Post Job"
          subtitle="Create a new job opportunity"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          <JobForm onSubmit={handleJobSubmit} />
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default PostJobPage;
