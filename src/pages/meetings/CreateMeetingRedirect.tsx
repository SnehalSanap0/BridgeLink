import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { addMeetingToHistory, generateRoomId, saveLatestRoom } from '../../services/meetingStorage';
import { useAuth } from '../../contexts/AuthContext';

const CreateMeetingRedirect: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    const roomId = generateRoomId('meet');
    saveLatestRoom(roomId);
    addMeetingToHistory({ roomId, createdAt: Date.now(), createdBy: user?.email || user?.uid });
    navigate(`/meet/${roomId}`, { replace: true });
  }, [navigate, user?.email, user?.uid]);

  return (
    <div className="min-h-screen flex items-center justify-center text-white">
      <div className="rounded-lg border border-gray-800 p-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <p className="text-gray-300">Creating your meeting...</p>
      </div>
    </div>
  );
};

export default CreateMeetingRedirect;
