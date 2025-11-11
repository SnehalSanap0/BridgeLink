import React, { useState, useEffect } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { Plus, Calendar, Filter, Search, Users, Trash2, Eye } from "lucide-react";
import { adminSidebarItems } from "../../constants/sidebarItems";
import {
  DashboardLayout,
  DashboardSidebar,
  DashboardHeader,
  DashboardMainContent,
  DashboardContent,
} from "../../components/layout";
import EventForm from "../../components/events/EventForm";
import EventCard from "../../components/events/EventCard";
import { EventService } from "../../services/eventService";
import type { Event, EventFormData } from "../../types/event";

const AdminEventsPage: React.FC = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<Event["type"] | "all">("all");
  const [selectedCollege, setSelectedCollege] = useState<string>("all");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sidebarItems = adminSidebarItems.map((item) =>
    item.label === "Events" ? { ...item, isActive: true, href: "/admin/events" } : item
  );

  const colleges = [
    "K.K. Wagh Institute of Engineering Education & Research (KKWIEER)",
    "MIT World Peace University, Pune (MIT-WPU)",
    "Vishwakarma Institute of Technology, Pune (VIT Pune)",
    "Veermata Jijabai Technological Institute, Mumbai (VJTI)",
    "College of Engineering Pune (COEP Tech)",
  ];

  useEffect(() => {
    loadEvents();
  }, []);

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

  const loadEvents = async () => {
    try {
      setLoading(true);
      // Admin can see all events across all colleges
      const eventsData = await EventService.getAllEvents();
      setEvents(eventsData);
    } catch (error) {
      console.error("AdminEventsPage: Error loading events:", error);
      alert("Error loading events: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (eventData: EventFormData) => {
    if (!user) {
      console.error("No user found");
      return;
    }

    try {
      setIsSubmitting(true);
      await EventService.createEvent(eventData, {
        id: user.uid,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email || "",
        college: user.college || colleges[0], // Default to first college if not set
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

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm("Are you sure you want to delete this event? This action cannot be undone.")) return;

    try {
      await EventService.deleteEvent(eventId);
      await loadEvents(); // Reload events
    } catch (error) {
      console.error("Error deleting event:", error);
      alert("Error deleting event. Please try again.");
    }
  };

  const handleViewEventDetails = (event: Event) => {
    // TODO: Implement detailed event view modal
    alert(`Event: ${event.title}\nRegistered Users: ${event.registeredUsers?.length || 0}\nOrganizer: ${event.organizer.name}`);
  };

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.organizer.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === "all" || event.type === selectedType;
    const matchesCollege = selectedCollege === "all" || event.college === selectedCollege;
    return matchesSearch && matchesType && matchesCollege;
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

  const collegeOptions = [
    { value: "all", label: "All Colleges" },
    ...colleges.map(college => ({ value: college, label: college }))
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
          subtitle="Manage events across all colleges"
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
                  <h1 className="text-2xl font-bold text-white">All Events</h1>
                  <p className="text-gray-400">Manage events across all colleges</p>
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
              <div className="flex flex-col lg:flex-row gap-4 mb-6">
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
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-400" />
                  <select
                    value={selectedCollege}
                    onChange={(e) => setSelectedCollege(e.target.value)}
                    className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {collegeOptions.map((college) => (
                      <option key={college.value} value={college.value}>
                        {college.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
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
                      <p className="text-2xl font-bold text-white">{events.length}</p>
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
                      <p className="text-gray-400 text-sm">Upcoming Events</p>
                      <p className="text-2xl font-bold text-white">{upcomingEvents.length}</p>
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
                      <p className="text-gray-400 text-sm">Total Registrations</p>
                      <p className="text-2xl font-bold text-white">
                        {events.reduce((sum, event) => sum + event.currentParticipants, 0)}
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
                      <p className="text-gray-400 text-sm">Past Events</p>
                      <p className="text-2xl font-bold text-white">{pastEvents.length}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Events Grid */}
              {filteredEvents.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">
                    {events.length === 0
                      ? "No events found"
                      : "No events match your filters"}
                  </h3>
                  <p className="text-gray-400 mb-6">
                    {events.length === 0
                      ? "Events created by alumni will appear here"
                      : "Try adjusting your search or filter criteria"}
                  </p>
                  {events.length === 0 && (
                    <button
                      onClick={() => setShowCreateForm(true)}
                      className="flex items-center px-6 py-3 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors mx-auto"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create First Event
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Upcoming Events */}
                  {upcomingEvents.length > 0 && (
                    <div className="mb-8">
                      <h2 className="text-xl font-semibold text-white mb-4">
                        Upcoming Events ({upcomingEvents.length})
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {upcomingEvents.map((event) => (
                          <div key={event.id} className="relative">
                            <EventCard
                              event={event}
                              showActions={false}
                            />
                            {/* Admin Actions Overlay */}
                            <div className="absolute top-4 right-4 flex space-x-2">
                              <button
                                onClick={() => handleViewEventDetails(event)}
                                className="p-2  hover:bg-gray-600 text-white rounded-lg transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteEvent(event.id)}
                                className="p-2 hover:bg-gray-600 text-white rounded-lg transition-colors"
                                title="Delete Event"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Past Events */}
                  {pastEvents.length > 0 && (
                    <div>
                      <h2 className="text-xl font-semibold text-white mb-4">
                        Past Events ({pastEvents.length})
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {pastEvents.map((event) => (
                          <div key={event.id} className="relative opacity-75">
                            <EventCard
                              event={event}
                              showActions={false}
                            />
                            {/* Admin Actions Overlay */}
                            <div className="absolute top-4 right-4 flex space-x-2">
                              <button
                                onClick={() => handleViewEventDetails(event)}
                                className="p-2  hover:bg-bg-gray-600 text-white rounded-lg transition-colors"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteEvent(event.id)}
                                className="p-2  hover:bg-gray-600 text-white rounded-lg transition-colors"
                                title="Delete Event"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default AdminEventsPage;
