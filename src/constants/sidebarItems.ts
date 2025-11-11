
import { BarChart3, Users, GraduationCap, MessageCircle, Calendar, Volleyball, Download, Mail, UserCheck, Hash, Shield, Video, Trophy } from 'lucide-react';
import { type SidebarItem } from '../components/layout';

export const adminSidebarItems: SidebarItem[] = [
  { icon: BarChart3, label: 'Dashboard', href: '/admin/dashboard' },
  { icon: Users, label: 'Student Directory', href: '/admin/students' },
  { icon: GraduationCap, label: 'Alumni Directory', href: '/admin/alumni' },
  { icon: UserCheck, label: 'User Management', href: '/admin/users' },
  { icon: Volleyball, label: 'Jobs', href: '/admin/manage-jobs' },
  { icon: MessageCircle, label: 'Mentorships', href: '/admin/mentorships' },
  { icon: Calendar, label: 'Events', href: '/admin/events' },
  { icon: Shield, label: 'Moderation', href: '/admin/moderation' },
  { icon: Download, label: 'Reports' }
];

export const alumniSidebarItems: SidebarItem[] = [
  { icon: BarChart3, label: 'Dashboard', href: '/alumni/dashboard' },
  { icon: Hash, label: 'Social', href: '/alumni/social' },
  { icon: Users, label: 'Alumni Directory', href: '/alumni/alumni' },
  { icon: Trophy, label: 'Leaderboard', href: '/alumni/leaderboard' },
  { icon: Volleyball, label: 'Jobs', href: '/alumni/jobs' },
  { icon: MessageCircle, label: 'Mentorships', href: '/alumni/mentorships' },
  { icon: Mail, label: 'Messages', href: '/alumni/chats' },
  { icon: Video, label: 'Create Meeting', href: '/alumni/create-meeting' },
  { icon: Calendar, label: 'Events', href: '/alumni/events' }
];

export const studentSidebarItems: SidebarItem[] = [
  { icon: BarChart3, label: 'Dashboard', href: '/student/dashboard' },
  { icon: Hash, label: 'Social', href: '/student/social' },
  { icon: Users, label: 'Alumni Directory', href: '/student/alumni' },
  { icon: Trophy, label: 'Leaderboard', href: '/student/leaderboard' },
  { icon: Volleyball, label: 'Jobs', href: '/student/jobs' },
  { icon: MessageCircle, label: 'Mentorships', href: '/student/mentorships' },
  { icon: Mail, label: 'Messages', href: '/student/chats' },
  { icon: Calendar, label: 'Events', href: '/student/events' }
];
