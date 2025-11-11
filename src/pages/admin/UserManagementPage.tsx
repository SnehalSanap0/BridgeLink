import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { notificationService } from '../../services/notificationService';
import { autoVerificationService } from '../../services/autoVerificationService';
import { doc, updateDoc, collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../firebase/config';
import LoadingSpinner from '../../components/LoadingSpinner';
import CSVUpload from '../../components/admin/CSVUpload';
import type { ParsedCSVData } from '../../components/admin/CSVUpload';
import { Check, X, User, Mail, GraduationCap, Building, Upload, FileText } from 'lucide-react';
import { adminSidebarItems } from '../../constants/sidebarItems';
import { 
  DashboardLayout, 
  DashboardSidebar, 
  DashboardHeader, 
  DashboardMainContent, 
  DashboardContent
} from '../../components/layout';
import type { VerificationResult, CSVUploadRecord } from '../../services/autoVerificationService';

interface PendingUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  college: string;
  branch: string;
  batchYear: number;
  createdAt: Date;
  isVerified?: boolean;
}

const UserManagementPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [processingUsers, setProcessingUsers] = useState<Set<string>>(new Set());
  const [showCSVUpload, setShowCSVUpload] = useState(false);
  const [isAutoVerifying, setIsAutoVerifying] = useState(false);
  const [verificationResults, setVerificationResults] = useState<VerificationResult | null>(null);
  const [activeCsv, setActiveCsv] = useState<CSVUploadRecord | null>(null);
  const [csvUploads, setCsvUploads] = useState<CSVUploadRecord[]>([]);

  const sidebarItems = adminSidebarItems.map(item => 
    item.href === '/admin/users' ? { ...item, isActive: true } : item
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (isProfileOpen && !target.closest('.profile-dropdown')) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileOpen]);

  // Load active CSV and CSV history
  useEffect(() => {
    if (!user?.college || !user?.branch) {
      console.error('Admin user missing college or branch information');
      setLoading(false);
      return;
    }

    // Load active CSV
    const loadActiveCsv = async () => {
      try {
        const active = await autoVerificationService.getActiveCsv(user.college, user.branch);
        setActiveCsv(active);
        
        const uploads = await autoVerificationService.getCsvUploads(user.college, user.branch);
        setCsvUploads(uploads);
      } catch (error) {
        console.error('Error loading CSV data:', error);
      }
    };

    loadActiveCsv();
  }, [user?.college, user?.branch]);

  useEffect(() => {
    if (!user?.college || !user?.branch) {
      console.error('Admin user missing college or branch information');
      setLoading(false);
      return;
    }

    // Set up real-time listener for users in the main collection
    const usersQuery = query(
      collection(db, 'users'),
      where('college', '==', user.college),
      where('branch', '==', user.branch)
    );

    const unsubscribe = onSnapshot(usersQuery, (snapshot) => {
      try {
        const users: PendingUser[] = [];
        snapshot.docs.forEach(doc => {
          const data = doc.data();
          // Only include students and alumni (not admins)
          if (data.role === 'student' || data.role === 'alumni') {
            users.push({
              id: doc.id,
              firstName: data.firstName || 'Unknown',
              lastName: data.lastName || 'User',
              email: data.email || 'No email',
              role: data.role,
              college: user.college,
              branch: user.branch,
              batchYear: data.batchYear || new Date().getFullYear(),
              createdAt: data.createdAt?.toDate() || new Date(),
              isVerified: data.isVerified || false
            });
          }
        });

        // Sort by creation date (newest first)
        const sortedUsers = users.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        
        setPendingUsers(sortedUsers);
        setLoading(false);
      } catch (error) {
        console.error('Error processing real-time user updates:', error);
        setLoading(false);
      }
    }, (error) => {
      console.error('Error in real-time user listener:', error);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [user?.college, user?.branch]);


  const handleUserVerification = async (userId: string, userName: string, approve: boolean) => {
    try {
      setProcessingUsers(prev => new Set(prev).add(userId));
      
      // Update user verification status in main users collection
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        isVerified: approve,
        verifiedAt: new Date(),
        verifiedBy: user?.uid
      });
      
      // Also update in the hierarchical structure
      // First find the user in the branch structure
      const targetUser = pendingUsers.find(u => u.id === userId);
      if (targetUser && user?.college && user?.branch) {
        try {
          // Update in the hierarchical structure based on role
          if (targetUser.role === 'student') {
            const hierarchicalUserRef = doc(
              db, 
              'colleges', user.college, 
              'branches', user.branch, 
              'students', targetUser.batchYear.toString(), 
              'users', userId
            );
            await updateDoc(hierarchicalUserRef, {
              isVerified: approve,
              verifiedAt: new Date(),
              verifiedBy: user?.uid
            });
          } else if (targetUser.role === 'alumni') {
            const hierarchicalUserRef = doc(
              db, 
              'colleges', user.college, 
              'branches', user.branch, 
              'alumni', targetUser.batchYear.toString(), 
              'users', userId
            );
            await updateDoc(hierarchicalUserRef, {
              isVerified: approve,
              verifiedAt: new Date(),
              verifiedBy: user?.uid
            });
          }
        } catch (hierarchicalError) {
          console.error('Error updating hierarchical user document:', hierarchicalError);
          // Continue with notification even if hierarchical update fails
        }
      }
      
      // Create notification for the user
      await notificationService.createUserVerificationNotification(
        userId,
        userName,
        approve
      );
      
      // No need to update local state - real-time listener will handle it automatically
    } catch (error) {
      console.error('Error updating user verification:', error);
    } finally {
      setProcessingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const handleCSVUploadSuccess = async (csvData: ParsedCSVData) => {
    if (!user?.uid || !user?.college || !user?.branch) {
      console.error('Missing admin information for CSV processing');
      return;
    }

    try {
      setIsAutoVerifying(true);
      
      // Store CSV upload record
      const csvUploadId = await autoVerificationService.storeCsvUpload(
        csvData,
        user.uid,
        user.college,
        user.branch
      );

      // Perform auto-verification
      const results = await autoVerificationService.autoVerifyUsers(
        csvData,
        user.uid,
        user.college,
        user.branch
      );

      // Update CSV upload record with results
      await autoVerificationService.updateCsvUploadResults(csvUploadId, results);

      setVerificationResults(results);
      setShowCSVUpload(false);
      
      // Reload active CSV data
      const active = await autoVerificationService.getActiveCsv(user.college, user.branch);
      setActiveCsv(active);
      
      const uploads = await autoVerificationService.getCsvUploads(user.college, user.branch);
      setCsvUploads(uploads);
      
      // Auto-verification completed
      
    } catch (error) {
      console.error('❌ CSV auto-verification failed:', error);
    } finally {
      setIsAutoVerifying(false);
    }
  };

  const handleCSVUploadError = (error: string) => {
    console.error('CSV upload error:', error);
  };

  if (loading) {
    return <LoadingSpinner />;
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
          title="User Management"
          subtitle={`${user?.college || 'College'} - ${user?.branch || 'Branch'} | Manage users in your branch`}
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <DashboardContent>
          <div className="space-y-6">
            {/* Auto-Verification Section */}
            <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="p-6 border-b border-gray-800">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-white flex items-center">
                      <Upload className="w-5 h-5 mr-2 text-blue-400" />
                      Auto-Verification System
                    </h3>
                    <p className="text-gray-400 text-sm mt-1">
                      {activeCsv 
                        ? `Active CSV: ${activeCsv.fileName} (${activeCsv.totalRecords} records) - New users are automatically verified`
                        : 'No active CSV - Upload a CSV file to enable automatic verification for new users'
                      }
                    </p>
                    {activeCsv && (
                      <div className="flex items-center mt-2 text-xs">
                        <div className="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
                        <span className="text-green-400">Auto-verification enabled</span>
                        <span className="text-gray-500 ml-4">Last used: {activeCsv.lastUsed ? new Date(activeCsv.lastUsed).toLocaleDateString() : 'Never'}</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => setShowCSVUpload(!showCSVUpload)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    {showCSVUpload ? 'Hide Upload' : (activeCsv ? 'Replace CSV' : 'Upload CSV')}
                  </button>
                </div>
              </div>
              
              {/* CSV History */}
              {csvUploads.length > 0 && (
                <div className="p-6 border-b border-gray-800">
                  <h4 className="text-white font-medium mb-3">CSV Upload History</h4>
                  <div className="space-y-2">
                    {csvUploads.slice(0, 3).map((upload) => (
                      <div key={upload.id} className="flex items-center justify-between bg-gray-800/50 rounded-lg p-3">
                        <div className="flex items-center">
                          <div className={`w-2 h-2 rounded-full mr-3 ${upload.isActive ? 'bg-green-400' : 'bg-gray-500'}`}></div>
                          <div>
                            <p className="text-white text-sm font-medium">{upload.fileName}</p>
                            <p className="text-gray-400 text-xs">
                              {upload.totalRecords} records • Uploaded {new Date(upload.uploadedAt).toLocaleDateString()}
                              {upload.isActive && ' • Currently Active'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-gray-300 text-sm">{upload.verifiedCount || 0} verified</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {showCSVUpload && (
                <div className="p-6">
                  <CSVUpload
                    onUploadSuccess={handleCSVUploadSuccess}
                    onUploadError={handleCSVUploadError}
                    isUploading={isAutoVerifying}
                  />
                </div>
              )}
              
              {/* Verification Results */}
              {verificationResults && (
                <div className="p-6 border-t border-gray-800">
                  <h4 className="text-white font-medium mb-4 flex items-center">
                    <Check className="w-4 h-4 mr-2 text-green-400" />
                    Auto-Verification Results
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div className="bg-gray-800/50 rounded-lg p-3">
                      <p className="text-gray-400 text-xs">Total Processed</p>
                      <p className="text-white text-lg font-semibold">{verificationResults.totalProcessed}</p>
                    </div>
                    <div className="bg-green-800/20 rounded-lg p-3">
                      <p className="text-gray-400 text-xs">Verified</p>
                      <p className="text-green-400 text-lg font-semibold">{verificationResults.verifiedCount}</p>
                    </div>
                    <div className="bg-red-800/20 rounded-lg p-3">
                      <p className="text-gray-400 text-xs">Not Found</p>
                      <p className="text-red-400 text-lg font-semibold">{verificationResults.notFoundCount}</p>
                    </div>
                    <div className="bg-blue-800/20 rounded-lg p-3">
                      <p className="text-gray-400 text-xs">Success Rate</p>
                      <p className="text-blue-400 text-lg font-semibold">
                        {verificationResults.totalProcessed > 0 
                          ? Math.round((verificationResults.verifiedCount / verificationResults.totalProcessed) * 100)
                          : 0}%
                      </p>
                    </div>
                  </div>
                  
                  {verificationResults.verifiedUsers.length > 0 && (
                    <div className="mb-4">
                      <h5 className="text-green-400 font-medium mb-2 text-sm">✅ Successfully Verified ({verificationResults.verifiedUsers.length})</h5>
                      <div className="max-h-32 overflow-y-auto">
                        {verificationResults.verifiedUsers.map((user, index) => (
                          <div key={index} className="text-gray-300 text-xs py-1">
                            • {user.name} (matched with {user.matchedRecord.name})
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {verificationResults.notFoundUsers.length > 0 && (
                    <div>
                      <h5 className="text-red-400 font-medium mb-2 text-sm">❌ Not Found in CSV ({verificationResults.notFoundUsers.length})</h5>
                      <div className="max-h-32 overflow-y-auto">
                        {verificationResults.notFoundUsers.map((user, index) => (
                          <div key={index} className="text-gray-400 text-xs py-1">
                            • {user.name} (Batch: {user.batchYear})
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <button
                    onClick={() => setVerificationResults(null)}
                    className="mt-4 text-gray-400 hover:text-white text-sm"
                  >
                    Clear Results
                  </button>
                </div>
              )}
            </div>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-lg border border-gray-800 p-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
                <div className="flex items-center">
                  <User className="w-8 h-8 text-gray-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-400">Total Users</p>
                    <p className="text-2xl font-bold text-white">{pendingUsers.length}</p>
                  </div>
                </div>
              </div>
              
              <div className="rounded-lg border border-gray-800 p-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
                <div className="flex items-center">
                  <Check className="w-8 h-8 text-green-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-400">Verified</p>
                    <p className="text-2xl font-bold text-white">
                      {pendingUsers.filter(u => u.isVerified).length}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="rounded-lg border border-gray-800 p-6" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
                <div className="flex items-center">
                  <X className="w-8 h-8 text-gray-400" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-400">Pending</p>
                    <p className="text-2xl font-bold text-white">
                      {pendingUsers.filter(u => !u.isVerified).length}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Users List */}
            <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
              <div className="p-6 border-b border-gray-800">
                <h3 className="text-lg font-semibold text-white">User Registrations</h3>
                <p className="text-gray-400 text-sm mt-1">
                  Manage user verification status for your college
                </p>
              </div>
              
              <div className="overflow-x-auto">
                {pendingUsers.length === 0 ? (
                  <div className="p-8 text-center">
                    <User className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">No users found</p>
                    <p className="text-gray-500 text-sm">Users from your college will appear here</p>
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-800">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Branch
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Batch
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {pendingUsers.map((pendingUser, index) => (
                        <tr key={`${pendingUser.id}-${index}`} className="hover:bg-gray-800">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                                <span className="text-white text-sm font-medium">
                                  {(pendingUser.firstName || 'U').charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-white">
                                  {pendingUser.firstName || 'Unknown'} {pendingUser.lastName || 'User'}
                                </div>
                                <div className="text-sm text-gray-400 flex items-center">
                                  <Mail className="w-3 h-3 mr-1" />
                                  {pendingUser.email || 'No email'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-600 text-white capitalize">
                              {pendingUser.role || 'Unknown'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                            <div className="flex items-center">
                              <Building className="w-4 h-4 mr-2 text-gray-400" />
                              {pendingUser.branch || 'Unknown'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                            <div className="flex items-center">
                              <GraduationCap className="w-4 h-4 mr-2 text-gray-400" />
                              {pendingUser.batchYear || 'N/A'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {pendingUser.isVerified ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-600 text-white">
                                <Check className="w-3 h-3 mr-1" />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-600 text-white">
                                <X className="w-3 h-3 mr-1" />
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            {!pendingUser.isVerified && (
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleUserVerification(
                                    pendingUser.id, 
                                    `${pendingUser.firstName || 'Unknown'} ${pendingUser.lastName || 'User'}`, 
                                    true
                                  )}
                                  disabled={processingUsers.has(pendingUser.id)}
                                  className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-3 py-1 rounded text-xs transition-colors flex items-center"
                                >
                                  <Check className="w-3 h-3 mr-1" />
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleUserVerification(
                                    pendingUser.id, 
                                    `${pendingUser.firstName || 'Unknown'} ${pendingUser.lastName || 'User'}`, 
                                    false
                                  )}
                                  disabled={processingUsers.has(pendingUser.id)}
                                  className="bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white px-3 py-1 rounded text-xs transition-colors flex items-center"
                                >
                                  <X className="w-3 h-3 mr-1" />
                                  Reject
                                </button>
                              </div>
                            )}
                            {pendingUser.isVerified && (
                              <span className="text-gray-400 text-xs">No actions available</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </DashboardContent>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default UserManagementPage;
