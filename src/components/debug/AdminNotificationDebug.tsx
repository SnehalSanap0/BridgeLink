import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../services/notificationService';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';

/**
 * Debug component to test admin notifications
 * Add this temporarily to any admin dashboard to test
 */
const AdminNotificationDebug: React.FC = () => {
  const { user } = useAuth();
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const testAdminNotification = async () => {
    if (!user?.college) {
      setDebugInfo('No user college found');
      return;
    }

    setLoading(true);
    setDebugInfo('Testing admin notification system...\n');

    try {
      // 1. Check if current user is admin
      setDebugInfo(prev => prev + `Current user: ${user.firstName} ${user.lastName} (${user.role})\n`);
      setDebugInfo(prev => prev + `College: ${user.college}\n`);

      // 2. Find all admins in the same college
      const adminsQuery = query(
        collection(db, 'users'),
        where('role', '==', 'admin'),
        where('college', '==', user.college)
      );
      
      const adminSnapshot = await getDocs(adminsQuery);
      const adminIds = adminSnapshot.docs.map(doc => doc.id);
      
      setDebugInfo(prev => prev + `Found ${adminIds.length} admins in ${user.college}:\n`);
      adminSnapshot.docs.forEach(doc => {
        const adminData = doc.data();
        setDebugInfo(prev => prev + `- ${adminData.firstName} ${adminData.lastName} (${doc.id})\n`);
      });

      // 3. Create a test notification
      if (adminIds.length > 0) {
        setDebugInfo(prev => prev + '\nCreating test notification...\n');
        
        await notificationService.notifyAdminsOfNewUser(
          'test-user-id',
          'Test Student',
          'test@example.com',
          'student',
          user.college,
          'Computer Science',
          adminIds
        );
        
        setDebugInfo(prev => prev + 'Test notification created successfully!\n');
        setDebugInfo(prev => prev + 'Check your notification bell in the header.\n');
      } else {
        setDebugInfo(prev => prev + 'No admins found to notify.\n');
      }

    } catch (error) {
      setDebugInfo(prev => prev + `Error: ${error}\n`);
      console.error('Debug test error:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearDebugInfo = () => {
    setDebugInfo('');
  };

  if (user?.role !== 'admin') {
    return (
      <div className="rounded-lg border border-gray-800 p-4 mb-4" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <p className="text-gray-400">This debug component is only for admins.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-800 p-6 mb-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <h3 className="text-lg font-semibold text-white mb-4">🔧 Admin Notification Debug</h3>
      
      <div className="space-y-4">
        <div className="flex space-x-3">
          <button
            onClick={testAdminNotification}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
          >
            {loading ? 'Testing...' : 'Test Admin Notification'}
          </button>
          
          <button
            onClick={clearDebugInfo}
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Clear Log
          </button>
        </div>

        {debugInfo && (
          <div className="bg-gray-900 p-4 rounded-lg">
            <h4 className="text-white font-medium mb-2">Debug Log:</h4>
            <pre className="text-green-400 text-sm whitespace-pre-wrap font-mono">
              {debugInfo}
            </pre>
          </div>
        )}

        <div className="text-xs text-gray-500">
          <p><strong>Instructions:</strong></p>
          <p>1. Click "Test Admin Notification" to simulate a new user registration</p>
          <p>2. Check the notification bell in the header for the test notification</p>
          <p>3. This will help verify the notification system is working</p>
        </div>
      </div>
    </div>
  );
};

export default AdminNotificationDebug;
