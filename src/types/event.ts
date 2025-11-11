export interface Event {
  id: string;
  title: string;
  description: string;
  type:
    | "hackathon"
    | "coding_competition"
    | "quiz_competition"
    | "workshop"
    | "seminar"
    | "other";
  date: string; // ISO string
  time: string; // HH:MM format
  location: string;
  college: string; // College name for multi-college support
  organizer: {
    id: string;
    name: string;
    email: string;
    college: string;
  };
  maxParticipants?: number;
  currentParticipants: number;
  registeredUsers: string[]; // Array of user IDs who registered
  requirements?: string;
  prizes?: string;
  registrationDeadline?: string; // ISO string
  isActive: boolean;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface EventFormData {
  title: string;
  description: string;
  type: Event["type"];
  date: string;
  time: string;
  location: string;
  maxParticipants?: number;
  requirements?: string;
  prizes?: string;
  registrationDeadline?: string;
}

export interface EventFilters {
  type?: Event["type"];
  dateFrom?: string;
  dateTo?: string;
  searchQuery?: string;
}
