import React from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Trophy,
  User,
  Edit,
  Trash2,
} from "lucide-react";
import type { Event } from "../../types/event";

interface EventCardProps {
  event: Event;
  onEdit?: (event: Event) => void;
  onDelete?: (eventId: string) => void;
  onRegister?: (eventId: string) => void;
  onViewParticipants?: (eventId: string) => void;
  showActions?: boolean;
  showParticipants?: boolean;
  isRegistered?: boolean;
}

const EventCard: React.FC<EventCardProps> = ({
  event,
  onEdit,
  onDelete,
  onRegister,
  onViewParticipants,
  showActions = false,
  showParticipants = false,
  isRegistered = false,
}) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getEventTypeColor = (type: Event["type"]) => {
    const colors = {
      hackathon: "bg-gray-600",
      coding_competition: "bg-gray-600",
      quiz_competition: "bg-gray-600",
      workshop: "bg-gray-600",
      seminar: "bg-gray-600",
      other: "bg-gray-600",
    };
    return colors[type] || colors.other;
  };

  const getEventTypeLabel = (type: Event["type"]) => {
    const labels = {
      hackathon: "Hackathon",
      coding_competition: "Coding Competition",
      quiz_competition: "Quiz Competition",
      workshop: "Workshop",
      seminar: "Seminar",
      other: "Other",
    };
    return labels[type] || "Other";
  };

  const isRegistrationOpen = () => {
    if (!event.registrationDeadline) return true;
    return new Date(event.registrationDeadline) > new Date();
  };

  const isEventFull = () => {
    if (!event.maxParticipants) return false;
    return event.currentParticipants >= event.maxParticipants;
  };

  return (
    <div
      className="rounded-lg border border-gray-800 p-6 hover:border-gray-700 transition-colors"
      style={{ backgroundColor: "rgb(30, 30, 32)" }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium text-white ${getEventTypeColor(
                event.type
              )}`}
            >
              {getEventTypeLabel(event.type)}
            </span>
            {!isRegistrationOpen() && (
              <span className="px-3 py-1 rounded-full text-xs font-medium text-white bg-gray-600">
                Closed
              </span>
            )}
            {isEventFull() && (
              <span className="px-3 py-1 rounded-full text-xs font-medium text-white bg-gray-600">
                Full
              </span>
            )}
          </div>
          <h3 className="text-xl font-bold text-white mb-2">{event.title}</h3>
          <p className="text-gray-400 text-sm line-clamp-2">
            {event.description}
          </p>
        </div>

        {showActions && (
          <div className="flex space-x-2 ml-4">
            {onEdit && (
              <button
                onClick={() => onEdit(event)}
                className="p-2 text-gray-400 hover:text-blue-400 transition-colors"
                title="Edit Event"
              >
                <Edit className="w-4 h-4" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(event.id)}
                className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                title="Delete Event"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Event Details */}
      <div className="space-y-3 mb-4">
        <div className="flex items-center text-gray-300">
          <Calendar className="w-4 h-4 mr-3 text-gray-400" />
          <span className="text-sm">{formatDate(event.date)}</span>
        </div>

        <div className="flex items-center text-gray-300">
          <Clock className="w-4 h-4 mr-3 text-gray-400" />
          <span className="text-sm">{formatTime(event.time)}</span>
        </div>

        <div className="flex items-center text-gray-300">
          <MapPin className="w-4 h-4 mr-3 text-gray-400" />
          <span className="text-sm">{event.location}</span>
        </div>

        <div className="flex items-center text-gray-300">
          <User className="w-4 h-4 mr-3 text-gray-400" />
          <span className="text-sm">Organized by {event.organizer.name}</span>
        </div>

        {event.maxParticipants && (
          <div className="flex items-center text-gray-300">
            <Users className="w-4 h-4 mr-3 text-gray-400" />
            <span className="text-sm">
              {event.currentParticipants} / {event.maxParticipants} participants
            </span>
          </div>
        )}
      </div>

      {/* Additional Information */}
      {(event.requirements || event.prizes) && (
        <div className="space-y-2 mb-4">
          {event.requirements && (
            <div>
              <h4 className="text-sm font-medium text-gray-300 mb-1">
                Requirements:
              </h4>
              <p className="text-sm text-gray-400">{event.requirements}</p>
            </div>
          )}

          {event.prizes && (
            <div>
              <h4 className="text-sm font-medium text-gray-300 mb-1 flex items-center">
                <Trophy className="w-4 h-4 mr-1" />
                Prizes:
              </h4>
              <p className="text-sm text-gray-400">{event.prizes}</p>
            </div>
          )}
        </div>
      )}

      {/* Participants Section for Alumni */}
      {showParticipants && onViewParticipants && (
        <div className="pt-4 border-t border-gray-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-400">Registered Participants</span>
            <span className="text-sm font-medium text-white">
              {event.currentParticipants} {event.maxParticipants ? `/ ${event.maxParticipants}` : ''}
            </span>
          </div>
          <button
            onClick={() => onViewParticipants(event.id)}
            className="w-full py-2 px-4 bg-gray-600 hover:bg-gray-500 text-white rounded-lg font-medium transition-colors flex items-center justify-center"
          >
            <Users className="w-4 h-4 mr-2" />
            View Participants ({event.currentParticipants})
          </button>
        </div>
      )}

      {/* Registration Button */}
      {onRegister && isRegistrationOpen() && !isEventFull() && (
        <div className="pt-4 border-t border-gray-800">
          <button
            onClick={() => onRegister(event.id)}
            disabled={isRegistered}
            className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
              isRegistered
                ? "bg-gray-700 text-gray-400 cursor-not-allowed"
                : "bg-gray-600 hover:bg-gray-500 text-white"
            }`}
          >
            {isRegistered ? "Registered" : "Register Now"}
          </button>
        </div>
      )}

      {/* Registration Status */}
      {!isRegistrationOpen() && (
        <div className="pt-4 border-t border-gray-800">
          <p className="text-sm text-gray-400 text-center">
            Registration closed on{" "}
            {event.registrationDeadline
              ? formatDate(event.registrationDeadline)
              : "N/A"}
          </p>
        </div>
      )}

      {isEventFull() && (
        <div className="pt-4 border-t border-gray-800">
          <p className="text-sm text-gray-400 text-center">Event is full</p>
        </div>
      )}
    </div>
  );
};

export default EventCard;
