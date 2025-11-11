import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { MentorshipService } from '../../services/mentorshipService';
import type { Chat, ChatMessage } from '../../types/mentorship';

interface ChatWindowProps {
  chat: Chat;
  onClose: () => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ chat, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;

    // Subscribe to real-time messages
    const unsubscribe = MentorshipService.subscribeToMessages(chat.id, (newMessages) => {
      setMessages(newMessages);
    });

    // Mark messages as read
    MentorshipService.markMessagesAsRead(chat.id, user.uid, user.role as 'student' | 'alumni');

    return unsubscribe;
  }, [chat.id, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !newMessage.trim()) return;

    setIsSending(true);
    try {
      await MentorshipService.sendMessage(
        chat.id,
        user.uid,
        `${user.firstName} ${user.lastName}`,
        user.role as 'student' | 'alumni',
        newMessage.trim()
      );
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const otherPersonName = user?.role === 'student' ? chat.alumniName : chat.studentName;

  return (
    <div className="w-full h-full flex flex-col border-l border-gray-700">
      {/* Header */}
      <div className="flex justify-between items-center p-6 border-b border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center text-white font-medium shadow-lg">
            {otherPersonName?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">{otherPersonName}</h2>
            <p className="text-sm text-gray-400">
              {user?.role === 'student' ? 'Your Mentor' : 'Your Mentee'} • Online
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-700 rounded-lg group md:inline-flex flex items-center gap-2"
        >
          <svg className="w-5 h-5 md:w-6 md:h-6 group-hover:rotate-90 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="md:hidden text-sm">Back</span>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        {messages.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center border border-gray-500/30">
              <div className="text-gray-400 text-3xl">💬</div>
            </div>
            <h3 className="text-xl font-medium text-white mb-3">Start your conversation</h3>
            <p className="text-gray-400 leading-relaxed max-w-md mx-auto">Send a message to begin your mentorship conversation and start building a meaningful connection!</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwnMessage = message.senderId === user?.uid;
            return (
              <div
                key={message.id}
                className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} animate-fade-in`}
              >
                <div className={`flex items-end gap-2 max-w-xs md:max-w-md ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'}`}>
                  {!isOwnMessage && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-600 to-gray-700 flex items-center justify-center text-white text-xs font-medium flex-shrink-0">
                      {otherPersonName?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                  <div
                    className={`px-3 md:px-4 py-2 md:py-3 rounded-2xl shadow-lg transition-all duration-200 hover:shadow-xl ${
                      isOwnMessage
                        ? 'bg-gray-600 text-white'
                        : 'text-gray-100 border border-gray-700'
                    } ${isOwnMessage ? 'rounded-br-md' : 'rounded-bl-md'}`}
                    style={{ backgroundColor: isOwnMessage ? undefined : 'rgb(30, 30, 32)' }}
                  >
                    <p className="text-sm leading-relaxed">{message.message}</p>
                    <p className={`text-xs mt-2 ${
                      isOwnMessage ? 'text-gray-200' : 'text-gray-400'
                    }`}>
                      {new Date(message.timestamp).toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input - Fixed at bottom */}
      <div className="p-6 border-t border-gray-700" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <form onSubmit={handleSendMessage}>
            <div className="flex gap-2 md:gap-3">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="w-full px-3 md:px-4 py-2 md:py-3 pr-10 md:pr-12 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-gray-400 transition-colors hover:bg-gray-600 hover:border-gray-500 text-sm md:text-base"
                  disabled={isSending}
                />
                {newMessage.trim() && (
                  <div className="absolute right-2 md:right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-pulse"></div>
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={isSending || !newMessage.trim()}
                className="px-4 md:px-6 py-2 md:py-3 bg-gray-600 text-white rounded-xl hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm md:text-base"
              >
                {isSending ? (
                <div className="flex items-center gap-1 md:gap-2">
                  <div className="w-3 h-3 md:w-4 md:h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span className="hidden md:inline">Sending</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 md:gap-2">
                  <span className="hidden md:inline">Send</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </div>
                )}
              </button>
          </div>
        </form>
      </div>
    </div>
  );
};
