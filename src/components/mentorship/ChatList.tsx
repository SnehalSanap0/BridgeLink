import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { MentorshipService } from '../../services/mentorshipService';
import type { Chat } from '../../types/mentorship';
import { ChatWindow } from './ChatWindow';
import LoadingSpinner from '../LoadingSpinner';

export const ChatList: React.FC = () => {
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    
    // Subscribe to real-time chats
    const unsubscribe = MentorshipService.subscribeToChats(
      user.uid,
      user.role as 'student' | 'alumni',
      (newChats) => {
        setChats(newChats);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [user]);

  const formatLastMessageTime = (date?: Date) => {
    if (!date) return '';
    
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const getUnreadCount = (chat: Chat) => {
    if (!user) return 0;
    return user.role === 'student' ? chat.unreadCount.student : chat.unreadCount.alumni;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="flex h-full rounded-xl overflow-hidden" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      {/* Chat List - Left Side */}
      <div className={`${selectedChat ? 'hidden md:flex' : 'flex'} md:w-1/3 w-full flex-col border-r border-gray-700`}>
        <div className="flex-1 overflow-y-auto">
          {chats.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-800 flex items-center justify-center">
                <div className="text-gray-400 text-2xl">💬</div>
              </div>
              <h3 className="text-lg font-medium text-white mb-2">No conversations yet</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                {user?.role === 'student' 
                  ? 'Send mentorship requests to alumni to start conversations.'
                  : 'Accept mentorship requests from students to start conversations.'
                }
              </p>
            </div>
          ) : (
            chats.map((chat) => {
              const otherPersonName = user?.role === 'student' ? chat.alumniName : chat.studentName;
              const unreadCount = getUnreadCount(chat);
              const isSelected = selectedChat?.id === chat.id;
              
              return (
                <div
                  key={chat.id}
                  onClick={() => setSelectedChat(chat)}
                  className={`p-4 border-b border-gray-700 last:border-b-0 cursor-pointer transition-colors hover:bg-gray-800 ${
                    isSelected 
                      ? 'bg-gray-600/20 border-l-4 border-l-gray-500' 
                      : ''
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-600 flex items-center justify-center text-white font-medium text-sm">
                          {otherPersonName?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium text-white">{otherPersonName}</h3>
                            {unreadCount > 0 && (
                              <span className="bg-gray-600 text-white text-xs px-2 py-1 rounded-full font-medium shadow-sm">
                                {unreadCount}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {user?.role === 'student' ? 'Mentor' : 'Mentee'}
                          </p>
                        </div>
                      </div>
                      {chat.lastMessage && (
                        <p className="text-sm text-gray-400 mt-2 truncate pl-12">
                          {chat.lastMessage}
                        </p>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 ml-2">
                      {formatLastMessageTime(chat.lastMessageAt)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Window - Right Side */}
      {selectedChat ? (
        <div className="w-full md:w-2/3">
          <ChatWindow
            chat={selectedChat}
            onClose={() => setSelectedChat(null)}
          />
        </div>
      ) : (
        <div className="hidden md:flex md:w-2/3 items-center justify-center" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
          <div className="text-center px-8">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gray-500/20 flex items-center justify-center border border-gray-500/30">
              <div className="text-gray-400 text-3xl">💬</div>
            </div>
            <h3 className="text-xl font-medium text-white mb-3">Select a conversation</h3>
            <p className="text-gray-400 leading-relaxed max-w-md">Choose a chat from the left to start messaging and continue your mentorship journey</p>
          </div>
        </div>
      )}
      
      {/* Mobile Chat List Overlay */}
      {selectedChat && (
        <div className="md:hidden fixed inset-0 z-50" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
          <ChatWindow
            chat={selectedChat}
            onClose={() => setSelectedChat(null)}
          />
        </div>
      )}
    </div>
  );
};
