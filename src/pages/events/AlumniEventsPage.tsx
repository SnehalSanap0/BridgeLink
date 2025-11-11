import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { Plus, Calendar, Filter, Search } from "lucide-react";
import { alumniSidebarItems } from "../../constants/sidebarItems";
import {
  DashboardLayout,
  DashboardSidebar,
  DashboardHeader,
  DashboardMainContent,
  DashboardContent,
} from "../../components/layout";
import EventForm from "../../components/events/EventForm";
import EventCard from "../../components/events/EventCard";
import ParticipantsList from "../../components/events/ParticipantsList";
import { EventService } from "../../services/eventService";
import type { Event, EventFormData } from "../../types/event";

const AlumniEventsPage: React.FC = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<Event["type"] | "all">(
    "all"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [selectedEventForParticipants, setSelectedEventForParticipants] = useState<Event | null>(null);

  const sidebarItems = alumniSidebarItems.map((item) =>
    item.href === "/alumni/events" ? { ...item, isActive: true } : item
  );

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      const eventsData = await EventService.getEventsByOrganizer(
        user?.uid || ""
      );
      setEvents(eventsData);
    } catch (error) {
      console.error("AlumniEventsPage: Error loading events:", error);
      alert("Error loading events: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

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

  const handleCreateEvent = async (eventData: EventFormData) => {
    if (!user) {
      return;
    }

    try {
      setIsSubmitting(true);

      await EventService.createEvent(eventData, {
        id: user.uid,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email || "",
        college: user.college || "",
      });
      setShowCreateForm(false);
      await loadEvents(); // Reload events
    } catch (error) {
      console.error("Error creating event:", error);
      alert(
        `Error creating event: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditEvent = () => {
    // TODO: Implement edit functionality
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm("Are you sure you want to delete this event?")) return;

    try {
      await EventService.deleteEvent(eventId);
      await loadEvents(); // Reload events
    } catch (error) {
      console.error("Error deleting event:", error);
    }
  };

  const handleViewParticipants = (eventId: string) => {
    const event = events.find(e => e.id === eventId);
    if (event) {
      setSelectedEventForParticipants(event);
      setShowParticipants(true);
    }
  };


  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === "all" || event.type === selectedType;
    return matchesSearch && matchesType;
  });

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
          title="Events Management"
          subtitle="Create and manage events for students"
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          {showCreateForm ? (
            <EventForm
              onSubmit={handleCreateEvent}
              onCancel={() => setShowCreateForm(false)}
              isLoading={isSubmitting}
            />
          ) : (
            <>
              {/* Header Actions */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-white">My Events</h1>
                  <p className="text-gray-400">Manage events you've created</p>
                </div>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="flex items-center px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Event
                </button>
              </div>

              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search events..."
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
              {events.length > 0 && (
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
                        <p className="text-gray-400 text-sm">Total Events</p>
                        <p className="text-2xl font-bold text-white">
                          {events.length}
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
                        <Calendar className="w-6 h-6 text-white" />
                      </div>
                      <div className="ml-4">
                        <p className="text-gray-400 text-sm">Active Events</p>
                        <p className="text-2xl font-bold text-white">
                          {
                            events.filter((e) => new Date(e.date) > new Date())
                              .length
                          }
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
                        <Calendar className="w-6 h-6 text-white" />
                      </div>
                      <div className="ml-4">
                        <p className="text-gray-400 text-sm">
                          Total Participants
                        </p>
                        <p className="text-2xl font-bold text-white">
                          {events.reduce(
                            (sum, event) => sum + event.currentParticipants,
                            0
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Events Grid */}
              {filteredEvents.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">
                    {events.length === 0
                      ? "No events created yet"
                      : "No events match your filters"}
                  </h3>
                  <p className="text-gray-400 mb-6">
                    {events.length === 0
                      ? "Create your first event to get started"
                      : "Try adjusting your search or filter criteria"}
                  </p>
                  {events.length === 0 && (
                    <button
                      onClick={() => setShowCreateForm(true)}
                      className="flex items-center px-6 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors mx-auto"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create Your First Event
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onEdit={handleEditEvent}
                      onDelete={handleDeleteEvent}
                      onViewParticipants={handleViewParticipants}
                      showActions={true}
                      showParticipants={true}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </DashboardContent>
      </DashboardMainContent>
      
      
      {/* Participants Side Panel */}
      {selectedEventForParticipants && (
        <ParticipantsList
          eventId={selectedEventForParticipants.id}
          eventTitle={selectedEventForParticipants.title}
          isOpen={showParticipants}
          onClose={() => {
            setShowParticipants(false);
            setSelectedEventForParticipants(null);
          }}
        />
      )}
    </DashboardLayout>
  );
};

export default AlumniEventsPage;
