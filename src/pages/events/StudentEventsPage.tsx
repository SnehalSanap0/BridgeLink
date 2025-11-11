import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, Filter, Search, Users, Clock } from "lucide-react";
import { studentSidebarItems } from "../../constants/sidebarItems";
import {
  DashboardLayout,
  DashboardSidebar,
  DashboardHeader,
  DashboardMainContent,
  DashboardContent,
} from "../../components/layout";
import EventCard from "../../components/events/EventCard";
import { EventService } from "../../services/eventService";
import type { Event } from "../../types/event";

const StudentEventsPage: React.FC = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<Event["type"] | "all">(
    "all"
  );
  const [registeredEvents, setRegisteredEvents] = useState<Set<string>>(
    new Set()
  );

  const sidebarItems = studentSidebarItems.map((item) =>
    item.href === "/student/events" ? { ...item, isActive: true } : item
  );

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      console.log("StudentEventsPage: Loading events...");
      const eventsData = await EventService.getAllEvents();
      console.log("StudentEventsPage: Loaded events:", eventsData);
      setEvents(eventsData);
    } catch (error) {
      console.error("StudentEventsPage: Error loading events:", error);
      alert("Error loading events: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUserRegistrations = useCallback(async () => {
    if (!user) return;
    
    try {
      const userEvents = await EventService.getUserRegisteredEvents(user.uid);
      const registeredIds = new Set(userEvents.map(event => event.id));
      setRegisteredEvents(registeredIds);
    } catch (error) {
      console.error("Error loading user registrations:", error);
    }
  }, [user]);

  useEffect(() => {
    loadEvents();
    if (user) {
      loadUserRegistrations();
    }
  }, [user, loadEvents, loadUserRegistrations]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (isProfileOpen && !target.closest(".profile-dropdown")) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isProfileOpen]);


  const handleRegisterForEvent = async (eventId: string) => {
    if (!user) {
      alert("Please log in to register for events");
      return;
    }

    try {
      await EventService.registerForEvent(eventId, user.uid);
      setRegisteredEvents((prev) => new Set([...prev, eventId]));
      // Reload events to get updated participant count
      await loadEvents();
      alert("Successfully registered for the event!");
    } catch (error) {
      console.error("Error registering for event:", error);
      alert(error instanceof Error ? error.message : "Failed to register for event");
    }
  };

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.organizer.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === "all" || event.type === selectedType;
    return matchesSearch && matchesType;
  });

  const upcomingEvents = filteredEvents.filter(
    (event) => new Date(event.date) > new Date()
  );
  const pastEvents = filteredEvents.filter(
    (event) => new Date(event.date) <= new Date()
  );

  const eventTypes = [
    { value: "all", label: "All Types" },
    { value: "hackathon", label: "Hackathon" },
    { value: "coding_competition", label: "Coding Competition" },
    { value: "quiz_competition", label: "Quiz Competition" },
    { value: "workshop", label: "Workshop" },
    { value: "seminar", label: "Seminar" },
    { value: "other", label: "Other" },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <DashboardSidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        items={sidebarItems}
      />
      <DashboardMainContent>
        <DashboardHeader
          title="Events"
          subtitle="Discover and participate in events organized by alumni"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">Upcoming Events</h1>
            <p className="text-gray-400">
              Join events organized by alumni and enhance your skills
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search events, organizers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={selectedType}
                onChange={(e) =>
                  setSelectedType(e.target.value as Event["type"] | "all")
                }
                className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {eventTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div
              className="rounded-lg p-6 border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-600">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Upcoming Events</p>
                  <p className="text-2xl font-bold text-white">
                    {upcomingEvents.length}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="rounded-lg p-6 border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-600">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">My Registrations</p>
                  <p className="text-2xl font-bold text-white">
                    {registeredEvents.size}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="rounded-lg p-6 border border-gray-800"
              style={{ backgroundColor: "rgb(30, 30, 32)" }}
            >
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-gray-600">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-gray-400 text-sm">Total Events</p>
                  <p className="text-2xl font-bold text-white">
                    {filteredEvents.length}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Upcoming Events */}
          {upcomingEvents.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                No upcoming events
              </h3>
              <p className="text-gray-400">
                {filteredEvents.length === 0
                  ? "No events match your current filters"
                  : "Check back later for new events"}
              </p>
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-white mb-4">
                  Upcoming Events
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {upcomingEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onRegister={handleRegisterForEvent}
                      isRegistered={registeredEvents.has(event.id)}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Past Events */}
          {pastEvents.length > 0 && (
            <div className="mt-12">
              <h2 className="text-xl font-semibold text-white mb-4">
                Past Events
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pastEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isRegistered={registeredEvents.has(event.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* No Events Message */}
          {filteredEvents.length === 0 && (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                No events found
              </h3>
              <p className="text-gray-400">
                Try adjusting your search or filter criteria to find events
              </p>
            </div>
          )}
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default StudentEventsPage;
