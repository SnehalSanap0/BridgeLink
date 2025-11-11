export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  college: string;
  branch: string;
  batchYear: number;
  rollNumber?: string;
  phoneNumber?: string;
  profilePicture?: string;
  isActive: boolean;
  joinedDate: string;
  lastActive?: string;
  emailVerified: boolean;
}

export interface BatchGroup {
  year: number;
  students: Student[];
  count: number;
}

export interface StudentDirectoryFilters {
  batchYear?: number;
  branch?: string;
  searchQuery?: string;
  isActive?: boolean;
}
