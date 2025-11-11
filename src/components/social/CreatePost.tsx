import React, { useState, useRef } from 'react';
import { Image, X, Globe, School, Send, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { socialService } from '../../services/socialService';
import type { PostVisibility } from '../../types/social';

interface CreatePostProps {
  onPostCreated?: () => void;
}

const CreatePost: React.FC<CreatePostProps> = ({ onPostCreated }) => {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>('college');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    // Validate files
    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        setError('Only image files are allowed');
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return false;
      }
      return true;
    });

    if (selectedFiles.length + validFiles.length > 4) {
      setError('Maximum 4 images allowed');
      return;
    }

    setSelectedFiles(prev => [...prev, ...validFiles]);
    setError(null);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim() && selectedFiles.length === 0) {
      setError('Please add some content or images');
      return;
    }

    if (!user) {
      setError('You must be logged in to post');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await socialService.createPost(
        {
          content: content.trim(),
          media: selectedFiles,
          visibility
        },
        {
          id: user.uid,
          name: `${user.firstName} ${user.lastName}`,
          role: user.role,
          college: user.college,
          branch: user.branch,
          photoUrl: undefined
        }
      );

      // Reset form
      setContent('');
      setSelectedFiles([]);
      setVisibility('college');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      onPostCreated?.();
    } catch (error) {
      console.error('Error creating post:', error);
      setError('Failed to create post. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="rounded-lg p-6 mb-6 border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <form onSubmit={handleSubmit}>
        {/* User Info */}
        <div className="flex items-center mb-4">
          <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center text-white font-semibold">
            {user?.firstName?.[0]?.toUpperCase()}
          </div>
          <div className="ml-3">
            <p className="text-white font-medium">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-gray-400 text-sm">
              {user?.role === 'student' ? 'Student' : 'Alumni'} • {user?.branch}
            </p>
          </div>
        </div>

        {/* Content Input */}
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What's on your mind?"
          className="w-full text-white rounded-lg p-4 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-700"
          style={{ backgroundColor: 'rgb(30, 30, 32)' }}
          rows={4}
          maxLength={2000}
        />

        {/* Character Count */}
        <div className="text-right text-gray-400 text-sm mt-1">
          {content.length}/2000
        </div>

        {/* Selected Images Preview */}
        {selectedFiles.length > 0 && (
          <div className="mt-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {selectedFiles.map((file, index) => (
                <div key={index} className="relative">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center space-x-4">
            {/* Image Upload */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center space-x-2 text-gray-400 hover:text-blue-400 transition-colors"
              disabled={selectedFiles.length >= 4}
            >
              <Image size={20} />
              <span className="text-sm">Photo</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Visibility Selector */}
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1">
                {visibility === 'college' ? (
                  <School size={16} className="text-gray-400" />
                ) : (
                  <Globe size={16} className="text-gray-400" />
                )}
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as PostVisibility)}
                  className="bg-gray-700 text-white rounded px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="college">My College</option>
                  <option value="global">All Colleges</option>
                </select>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading || (!content.trim() && selectedFiles.length === 0)}
            className="flex items-center space-x-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors"
          >
            {isLoading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
            <span>{isLoading ? 'Posting...' : 'Post'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;
