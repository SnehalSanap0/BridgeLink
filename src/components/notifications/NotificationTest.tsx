import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../services/notificationService';

/**
 * Test component to demonstrate notification functionality
 * This can be temporarily added to any dashboard for testing
 */
const NotificationTest: React.FC = () => {
  const { user } = useAuth();

  const createTestNotification = async (type: string) => {
    if (!user?.uid) return;

    try {
      switch (type) {
        case 'mentorship_request':
          await notificationService.createNotification({
            userId: user.uid,
            type: 'mentorship_request',
            title: 'New Mentorship Request',
            message: 'John Doe has sent you a mentorship request',
            data: {
              studentId: 'test-student-id',
              studentName: 'John Doe',
              actionUrl: '/alumni/mentorships'
            }
          });
          break;

        case 'mentorship_accepted':
          await notificationService.createNotification({
            userId: user.uid,
            type: 'mentorship_accepted',
            title: 'Mentorship Request Accepted',
            message: 'Sarah Wilson has accepted your mentorship request',
            data: {
              mentorId: 'test-mentor-id',
              mentorName: 'Sarah Wilson',
              actionUrl: '/student/chats'
            }
          });
          break;

        case 'event_registration':
          await notificationService.createNotification({
            userId: user.uid,
            type: 'event_registration',
            title: 'New Event Registration',
            message: 'Someone has registered for your event: Tech Innovation Hackathon 2024',
            data: {
              eventId: 'test-event-id',
              eventTitle: 'Tech Innovation Hackathon 2024',
              actionUrl: '/alumni/events'
            }
          });
          break;

        case 'message_received':
          await notificationService.createNotification({
            userId: user.uid,
            type: 'message_received',
            title: 'New Message',
            message: 'Alex Johnson: Hey! How are you doing?',
            data: {
              chatId: 'test-chat-id',
              senderId: 'test-sender-id',
              senderName: 'Alex Johnson',
              actionUrl: '/student/chats'
            }
          });
          break;

        case 'system_announcement':
          await notificationService.createNotification({
            userId: user.uid,
            type: 'system_announcement',
            title: 'System Maintenance',
            message: 'Scheduled maintenance will occur tonight from 2-4 AM',
            data: {
              actionUrl: '/admin/settings'
            }
          });
          break;

        case 'new_user_registration':
          await notificationService.createNotification({
            userId: user.uid,
            type: 'new_user_registration',
            title: 'New User Registration',
            message: 'John Smith (student) from Computer Science has registered and needs verification',
            data: {
              newUserId: 'test-user-id',
              newUserName: 'John Smith',
              newUserRole: 'student',
              actionUrl: '/admin/users'
            }
          });
          break;

        case 'user_verified':
          await notificationService.createNotification({
            userId: user.uid,
            type: 'user_verified',
            title: 'Account Verified',
            message: 'Your account has been verified by an admin. You can now access all features.',
            data: {
              actionUrl: '/dashboard'
            }
          });
          break;
      }

      console.log(`Created test notification: ${type}`);
    } catch (error) {
      console.error('Error creating test notification:', error);
    }
  };

  if (!user) return null;

  return (
    <div className="rounded-lg border border-gray-800 p-6 mb-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <h3 className="text-lg font-semibold text-white mb-4">🔔 Notification System Test</h3>
      <p className="text-gray-400 text-sm mb-4">
        Click the buttons below to create test notifications and see them appear in the notification bell.
      </p>
      
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <button
          onClick={() => createTestNotification('mentorship_request')}
          className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
        >
          Mentorship Request
        </button>
        
        <button
          onClick={() => createTestNotification('mentorship_accepted')}
          className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
        >
          Request Accepted
        </button>
        
        <button
          onClick={() => createTestNotification('event_registration')}
          className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
        >
          Event Registration
        </button>
        
        <button
          onClick={() => createTestNotification('message_received')}
          className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
        >
          New Message
        </button>
        
        <button
          onClick={() => createTestNotification('system_announcement')}
          className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
        >
          System Alert
        </button>
        
        <button
          onClick={() => createTestNotification('new_user_registration')}
          className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
        >
          New User Registration
        </button>
        
        <button
          onClick={() => createTestNotification('user_verified')}
          className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
        >
          User Verified
        </button>
      </div>
      
      <div className="mt-4 p-3 bg-gray-800 rounded-lg">
        <p className="text-gray-300 text-xs">
          💡 <strong>Testing Instructions:</strong>
          <br />1. Click any button above to create a test notification
          <br />2. Look at the notification bell in the header - you should see a red badge with the count
          <br />3. Click the bell to see the notification dropdown
          <br />4. Click on notifications to mark them as read or delete them
        </p>
      </div>
    </div>
  );
};

export default NotificationTest;
