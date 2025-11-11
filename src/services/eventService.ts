import { db } from "../firebase/config";
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  query,
  orderBy,
  where,
  serverTimestamp,
} from "firebase/firestore";
import type { Event, EventFormData } from "../types/event";
import { notificationService } from "./notificationService";

/**
 * Service for managing events in Firebase Firestore
 * Database structure: events/{eventId}
 */
export class EventService {
  private static readonly COLLECTION_NAME = "events";

  /**
   * Create a new event
   */
  static async createEvent(
    eventData: EventFormData,
    organizer: { id: string; name: string; email: string; college: string }
  ): Promise<string> {
    try {
      const eventRef = collection(db, this.COLLECTION_NAME);

      const eventDoc = {
        ...eventData,
        organizer,
        college: organizer.college,
        currentParticipants: 0,
        registeredUsers: [],
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const docRef = await addDoc(eventRef, eventDoc);
      return docRef.id;
    } catch (error) {
      console.error("Error creating event:", error);
      console.error("Error details:", {
        message: error instanceof Error ? error.message : "Unknown error",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        code: (error as any)?.code,
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw new Error("Failed to create event");
    }
  }

  /**
   * Get all active events
   */
  static async getAllEvents(): Promise<Event[]> {
    try {
      const eventsRef = collection(db, this.COLLECTION_NAME);
      
      // First try without ordering to avoid index issues
      const q = query(
        eventsRef,
        where("isActive", "==", true)
      );

      const querySnapshot = await getDocs(q);
      
      const events: Event[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        
        // Ensure all required fields exist with defaults
        const event: Event = {
          id: doc.id,
          title: data.title || "",
          description: data.description || "",
          type: data.type || "other",
          date: data.date || "",
          time: data.time || "",
          location: data.location || "",
          college: data.college || "",
          organizer: data.organizer || { id: "", name: "", email: "", college: "" },
          maxParticipants: data.maxParticipants,
          currentParticipants: data.currentParticipants || 0,
          registeredUsers: data.registeredUsers || [],
          requirements: data.requirements,
          prizes: data.prizes,
          registrationDeadline: data.registrationDeadline,
          isActive: data.isActive !== false,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        };
        
        events.push(event);
      });
      
      // Sort by date on the client side
      events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      return events;
    } catch (error) {
      console.error("Error fetching events:", error);
      console.error("Error details:", error);
      throw new Error("Failed to fetch events");
    }
  }

  /**
   * Get events by organizer
   */
  static async getEventsByOrganizer(organizerId: string): Promise<Event[]> {
    try {
      const eventsRef = collection(db, this.COLLECTION_NAME);
      
      // Remove ordering to avoid index issues, sort on client side
      const q = query(
        eventsRef,
        where("organizer.id", "==", organizerId)
      );

      const querySnapshot = await getDocs(q);
      
      const events: Event[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        
        // Ensure all required fields exist with defaults
        const event: Event = {
          id: doc.id,
          title: data.title || "",
          description: data.description || "",
          type: data.type || "other",
          date: data.date || "",
          time: data.time || "",
          location: data.location || "",
          college: data.college || "",
          organizer: data.organizer || { id: "", name: "", email: "", college: "" },
          maxParticipants: data.maxParticipants,
          currentParticipants: data.currentParticipants || 0,
          registeredUsers: data.registeredUsers || [],
          requirements: data.requirements,
          prizes: data.prizes,
          registrationDeadline: data.registrationDeadline,
          isActive: data.isActive !== false,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        };
        
        events.push(event);
      });
      
      // Sort by creation date on client side (newest first)
      events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      return events;
    } catch (error) {
      console.error("Error fetching organizer events:", error);
      console.error("Error details:", error);
      throw new Error("Failed to fetch organizer events");
    }
  }

  /**
   * Update an event
   */
  static async updateEvent(
    eventId: string,
    eventData: Partial<EventFormData>
  ): Promise<void> {
    try {
      const eventRef = doc(db, this.COLLECTION_NAME, eventId);
      await updateDoc(eventRef, {
        ...eventData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating event:", error);
      throw new Error("Failed to update event");
    }
  }

  /**
   * Delete an event (soft delete by setting isActive to false)
   */
  static async deleteEvent(eventId: string): Promise<void> {
    try {
      const eventRef = doc(db, this.COLLECTION_NAME, eventId);
      await updateDoc(eventRef, {
        isActive: false,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error deleting event:", error);
      throw new Error("Failed to delete event");
    }
  }

  /**
   * Register for an event with proper user tracking
   */
  static async registerForEvent(eventId: string, userId: string): Promise<void> {
    try {
      const eventRef = doc(db, this.COLLECTION_NAME, eventId);
      
      // Get current event data to check registration status
      const eventDoc = await getDoc(eventRef);
      if (!eventDoc.exists()) {
        throw new Error("Event not found");
      }
      
      const eventData = eventDoc.data() as Event;
      
      // Check if user is already registered
      if (eventData.registeredUsers?.includes(userId)) {
        throw new Error("User already registered for this event");
      }
      
      // Check if event is full
      if (eventData.maxParticipants && eventData.currentParticipants >= eventData.maxParticipants) {
        throw new Error("Event is full");
      }
      
      // Add user to registered users and increment count
      const updatedRegisteredUsers = [...(eventData.registeredUsers || []), userId];
      await updateDoc(eventRef, {
        registeredUsers: updatedRegisteredUsers,
        currentParticipants: updatedRegisteredUsers.length,
        updatedAt: serverTimestamp(),
      });

      // Invalidate participant cache for this event
      this.participantCache.delete(eventId);

      // Create notification for event organizer
      // Note: We'll need to get user data to get the student name
      // For now, we'll create a basic notification
      try {
        await notificationService.createNotification({
          userId: eventData.organizer.id,
          type: 'event_registration',
          title: 'New Event Registration',
          message: `Someone has registered for your event: ${eventData.title}`,
          data: {
            eventId,
            eventTitle: eventData.title,
            actionUrl: '/alumni/events'
          }
        });
      } catch (notificationError) {
        console.error('Error creating event registration notification:', notificationError);
        // Don't throw here as the main registration was successful
      }
    } catch (error) {
      console.error("Error registering for event:", error);
      throw error;
    }
  }

  /**
   * Unregister from an event
   */
  static async unregisterFromEvent(eventId: string, userId: string): Promise<void> {
    try {
      const eventRef = doc(db, this.COLLECTION_NAME, eventId);
      
      // Get current event data
      const eventDoc = await getDoc(eventRef);
      if (!eventDoc.exists()) {
        throw new Error("Event not found");
      }
      
      const eventData = eventDoc.data() as Event;
      
      // Remove user from registered users
      const updatedRegisteredUsers = (eventData.registeredUsers || []).filter(id => id !== userId);
      await updateDoc(eventRef, {
        registeredUsers: updatedRegisteredUsers,
        currentParticipants: updatedRegisteredUsers.length,
        updatedAt: serverTimestamp(),
      });

      // Invalidate participant cache for this event
      this.participantCache.delete(eventId);

      console.log("Unregistered from event:", eventId, "User:", userId);
    } catch (error) {
      console.error("Error unregistering from event:", error);
      throw error;
    }
  }

  /**
   * Get events by college
   */
  static async getEventsByCollege(college: string): Promise<Event[]> {
    try {
      const eventsRef = collection(db, this.COLLECTION_NAME);
      const q = query(
        eventsRef,
        where("college", "==", college),
        where("isActive", "==", true),
        orderBy("date", "asc")
      );

      const querySnapshot = await getDocs(q);
      const events: Event[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        events.push({
          id: doc.id,
          ...data,
          createdAt:
            data.createdAt?.toDate?.()?.toISOString() ||
            new Date().toISOString(),
          updatedAt:
            data.updatedAt?.toDate?.()?.toISOString() ||
            new Date().toISOString(),
        } as Event);
      });

      return events;
    } catch (error) {
      console.error("Error fetching events by college:", error);
      throw new Error("Failed to fetch events by college");
    }
  }

  /**
   * Get user's registered events
   */
  static async getUserRegisteredEvents(userId: string): Promise<Event[]> {
    try {
      const eventsRef = collection(db, this.COLLECTION_NAME);
      const q = query(
        eventsRef,
        where("registeredUsers", "array-contains", userId),
        where("isActive", "==", true)
      );

      const querySnapshot = await getDocs(q);
      const events: Event[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        events.push({
          id: doc.id,
          ...data,
          createdAt:
            data.createdAt?.toDate?.()?.toISOString() ||
            new Date().toISOString(),
          updatedAt:
            data.updatedAt?.toDate?.()?.toISOString() ||
            new Date().toISOString(),
        } as Event);
      });

      // Sort by date on client side
      events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      return events;
    } catch (error) {
      console.error("Error fetching user registered events:", error);
      throw new Error("Failed to fetch user registered events");
    }
  }

  // Cache for participant data (5 minute TTL)
  private static participantCache = new Map<string, {
    data: Array<{id: string, name: string, email: string, college: string, branch: string}>;
    timestamp: number;
  }>();
  
  private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Get participant details for an event (optimized with caching and batch queries)
   */
  static async getEventParticipants(eventId: string): Promise<Array<{id: string, name: string, email: string, college: string, branch: string}>> {
    try {
      // Check cache first
      const cached = this.participantCache.get(eventId);
      if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
        return cached.data;
      }
      
      // First get the event to get the registered user IDs
      const eventRef = doc(db, this.COLLECTION_NAME, eventId);
      const eventDoc = await getDoc(eventRef);
      
      if (!eventDoc.exists()) {
        throw new Error("Event not found");
      }
      
      const eventData = eventDoc.data() as Event;
      const registeredUserIds = eventData.registeredUsers || [];
      
      if (registeredUserIds.length === 0) {
        return [];
      }
      
      // Optimized approach: Use the flat users collection first (fastest)
      let participants = await this.getParticipantsFromUsersCollection(registeredUserIds);
      
      // If not found in users collection, try hierarchical structure
      if (participants.length === 0) {
        participants = await this.getParticipantsFromHierarchy(registeredUserIds);
      }
      
      // Cache the results
      this.participantCache.set(eventId, {
        data: participants,
        timestamp: Date.now()
      });
      
      return participants;
      
    } catch (error) {
      console.error("Error fetching event participants:", error);
      throw new Error("Failed to fetch event participants");
    }
  }

  /**
   * Fast lookup in flat users collection
   */
  private static async getParticipantsFromUsersCollection(registeredUserIds: string[]): Promise<Array<{id: string, name: string, email: string, college: string, branch: string}>> {
    try {
      const usersRef = collection(db, "users");
      const usersSnapshot = await getDocs(usersRef);
      
      const participants: Array<{id: string, name: string, email: string, college: string, branch: string}> = [];
      
      usersSnapshot.forEach((doc) => {
        if (registeredUserIds.includes(doc.id)) {
          const userData = doc.data();
          participants.push({
            id: doc.id,
            name: `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
            email: userData.email || '',
            college: userData.college || 'Unknown',
            branch: userData.branch || 'Unknown'
          });
        }
      });
      
      return participants;
      
    } catch {
      return [];
    }
  }

  /**
   * Optimized hierarchical lookup with batch processing
   */
  private static async getParticipantsFromHierarchy(registeredUserIds: string[]): Promise<Array<{id: string, name: string, email: string, college: string, branch: string}>> {
    
    const participants: Array<{id: string, name: string, email: string, college: string, branch: string}> = [];
    
    const colleges = [
      "K.K. Wagh Institute of Engineering Education & Research (KKWIEER)",
      "MIT World Peace University, Pune (MIT-WPU)", 
      "Vishwakarma Institute of Technology, Pune (VIT Pune)",
      "Veermata Jijabai Technological Institute, Mumbai (VJTI)",
      "College of Engineering Pune (COEP Tech)"
    ];
    
    const branches = [
      "Computer Science and Engineering",
      "Information Technology", 
      "Electronics and Communication Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Electrical Engineering"
    ];
    
    // Batch all queries for parallel execution
    const queryPromises: Promise<void>[] = [];
    
    for (const college of colleges) {
      for (const branch of branches) {
        // Add student query
        queryPromises.push(
          this.queryCollegeBranch(college, branch, "students", registeredUserIds, participants)
        );
        
        // Add alumni query  
        queryPromises.push(
          this.queryCollegeBranch(college, branch, "alumni", registeredUserIds, participants)
        );
      }
    }
    
    // Execute all queries in parallel
    await Promise.allSettled(queryPromises);
    
    // If still no participants found, create placeholder entries
    if (participants.length === 0 && registeredUserIds.length > 0) {
      registeredUserIds.forEach(userId => {
        participants.push({
          id: userId,
          name: 'Anonymous User',
          email: 'Email not available',
          college: 'Unknown',
          branch: 'Unknown'
        });
      });
    }
    
    return participants;
  }

  /**
   * Query a specific college/branch combination
   */
  private static async queryCollegeBranch(
    college: string, 
    branch: string, 
    userType: "students" | "alumni",
    registeredUserIds: string[],
    participants: Array<{id: string, name: string, email: string, college: string, branch: string}>
  ): Promise<void> {
    try {
      const userRef = collection(db, "colleges", college, "branches", branch, userType);
      const snapshot = await getDocs(userRef);
      
      snapshot.forEach((doc) => {
        if (registeredUserIds.includes(doc.id)) {
          const userData = doc.data();
          participants.push({
            id: doc.id,
            name: `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
            email: userData.email || '',
            college: college,
            branch: branch
          });
        }
      });
      
    } catch {
      // Silently continue if collection doesn't exist
    }
  }
}
