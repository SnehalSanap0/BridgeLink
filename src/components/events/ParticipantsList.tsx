import React, { useState, useEffect, useCallback } from "react";
import { X, Users, Mail, GraduationCap, Building } from "lucide-react";
import { EventService } from "../../services/eventService";

interface Participant {
  id: string;
  name: string;
  email: string;
  college: string;
  branch: string;
}

interface ParticipantsListProps {
  eventId: string;
  eventTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

const ParticipantsList: React.FC<ParticipantsListProps> = ({
  eventId,
  eventTitle,
  isOpen,
  onClose,
}) => {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadParticipants = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const participantData = await EventService.getEventParticipants(eventId);
      setParticipants(participantData);
    } catch (error) {
      console.error("Error loading participants:", error);
      setError(error instanceof Error ? error.message : "Failed to load participants");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (isOpen && eventId) {
      loadParticipants();
    }
  }, [isOpen, eventId, loadParticipants]);

  return (
    <div 
      className={`fixed inset-y-0 right-0 w-96 bg-gray-800 shadow-xl z-50 flex flex-col border-l border-gray-700 transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
      style={{ backgroundColor: "rgb(30, 30, 32)" }}
    >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Event Participants
            </h2>
            <p className="text-gray-400 text-sm mt-1">{eventTitle}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              <span className="ml-3 text-gray-400">Loading participants...</span>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="text-red-400 mb-2">Error loading participants</div>
              <div className="text-gray-400 text-sm">{error}</div>
              <button
                onClick={loadParticipants}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : participants.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">No Participants Yet</h3>
              <p className="text-gray-400">
                No one has registered for this event yet. Share the event to get more participants!
              </p>
            </div>
          ) : (
            <>
              {/* Participants Count */}
              <div className="mb-6">
                <div className="flex items-center text-gray-300">
                  <Users className="w-4 h-4 mr-2" />
                  <span className="font-medium">
                    {participants.length} participant{participants.length !== 1 ? 's' : ''} registered
                  </span>
                </div>
              </div>

              {/* Participants List */}
              <div className="space-y-4">
                {participants.map((participant) => (
                  <div
                    key={participant.id}
                    className="bg-gray-700 rounded-lg p-4 border border-gray-600"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-white mb-2">
                          {participant.name || 'Anonymous User'}
                        </h4>
                        
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center text-gray-300">
                            <Mail className="w-4 h-4 mr-2 text-gray-400" />
                            <span>{participant.email || 'No email provided'}</span>
                          </div>
                          
                          <div className="flex items-center text-gray-300">
                            <Building className="w-4 h-4 mr-2 text-gray-400" />
                            <span className="truncate" title={participant.college}>
                              {participant.college.length > 30 
                                ? `${participant.college.substring(0, 30)}...` 
                                : participant.college}
                            </span>
                          </div>
                          
                          <div className="flex items-center text-gray-300">
                            <GraduationCap className="w-4 h-4 mr-2 text-gray-400" />
                            <span>{participant.branch}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Export Options */}
              <div className="mt-6 pt-6 border-t border-gray-700">
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => {
                      const csvContent = [
                        ['Name', 'Email', 'College', 'Branch'],
                        ...participants.map(p => [p.name, p.email, p.college, p.branch])
                      ].map(row => row.map(field => `"${field}"`).join(',')).join('\n');
                      
                      const blob = new Blob([csvContent], { type: 'text/csv' });
                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${eventTitle.replace(/[^a-z0-9]/gi, '_')}_participants.csv`;
                      a.click();
                      window.URL.revokeObjectURL(url);
                    }}
                    className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors text-sm"
                  >
                    Export as CSV
                  </button>
                  
                  <button
                    onClick={() => {
                      const emailList = participants.map(p => p.email).filter(email => email).join('; ');
                      navigator.clipboard.writeText(emailList);
                      alert('Email addresses copied to clipboard!');
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors text-sm"
                  >
                    Copy Email Addresses
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
    </div>
  );
};

export default ParticipantsList;
