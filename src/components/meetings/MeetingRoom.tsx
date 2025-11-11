import React from 'react';

interface MeetingRoomProps {
  roomId: string;
  userName?: string;
}

// Simple iframe-based Jitsi integration
// Jitsi public instance: https://meet.jit.si/<room>
// You can swap with your own deployment if available
const MeetingRoom: React.FC<MeetingRoomProps> = ({ roomId, userName }) => {
  const url = `https://meet.jit.si/${encodeURIComponent(roomId)}#userInfo.displayName=${encodeURIComponent(
    userName || 'Guest'
  )}`;

  return (
    <div className="w-full h-[80vh] rounded-lg overflow-hidden border border-gray-800" style={{ backgroundColor: 'rgb(20, 20, 22)' }}>
      <iframe
        title={`Jitsi Room ${roomId}`}
        src={url}
        allow="camera; microphone; fullscreen; display-capture; clipboard-write"
        className="w-full h-full"
      />
    </div>
  );
};

export default MeetingRoom;
