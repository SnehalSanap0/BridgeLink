import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { MentorshipService } from '../../services/mentorshipService';
import { generateEmbeddingForUser, generateEmbeddingsForAllUsers } from '../../services/embeddingsService';
import type { MentorMatch } from '../../types/mentorship';
import LoadingSpinner from '../LoadingSpinner';

interface AIMatchedMentorsProps {
  onSelectMentor: (mentorId: string) => void;
}

const AIMatchedMentors: React.FC<AIMatchedMentorsProps> = ({ onSelectMentor }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<MentorMatch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [filterLocation, setFilterLocation] = useState(false);
  const [filterAvailability, setFilterAvailability] = useState(false);
  const [generatingEmbedding, setGeneratingEmbedding] = useState(false);
  const [embeddingStatus, setEmbeddingStatus] = useState<string | null>(null);
  const [matchingTime, setMatchingTime] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  const fetchMatches = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setMatchingTime(null);
      const startTime = Date.now();
      
      const mentorMatches = await MentorshipService.findMatchingMentors(
        user.uid,
        {
          limit: 5,
          filterByLocation: filterLocation,
          filterByAvailability: filterAvailability
        }
      );
      
      const endTime = Date.now();
      setMatchingTime(endTime - startTime);
      setMatches(mentorMatches);
      
      if (mentorMatches.length === 0) {
        console.log('No mentor matches found');
        setError('No mentor matches found. This could be because:\n• No alumni in your branch yet\n• Try different filter settings\n• Generate AI embeddings for better matching');
      } else {
        setError(null);
      }
    } catch (err) {
      console.error('Error fetching AI matches:', err);
      setError('Matching failed. This could be due to:\n• Network connectivity issues\n• Database access problems\n• Try refreshing the page');
    } finally {
      setLoading(false);
    }
  };

  // Only fetch matches when expanded and not yet initialized
  useEffect(() => {
    if (isExpanded && !hasInitialized && user) {
      setHasInitialized(true);
      fetchMatches();
    }
  }, [isExpanded, hasInitialized, user]);

  // Re-fetch when filters change (only if already initialized)
  useEffect(() => {
    if (hasInitialized && user) {
      fetchMatches();
    }
  }, [filterLocation, filterAvailability]);

  const handleToggleExpanded = () => {
    setIsExpanded(!isExpanded);
  };

  const handleGenerateEmbedding = async () => {
    if (!user) return;
    
    setGeneratingEmbedding(true);
    setEmbeddingStatus('Generating AI embedding for your profile...');
    
    try {
      const success = await generateEmbeddingForUser(user.uid);
      
      if (success) {
        setEmbeddingStatus('✓ Embedding generated successfully! Refreshing matches...');
        setTimeout(() => {
          setEmbeddingStatus(null);
          if (hasInitialized) {
            fetchMatches();
          }
        }, 2000);
      } else {
        setEmbeddingStatus('✗ Failed to generate embedding. Please check the console for errors.');
        setTimeout(() => setEmbeddingStatus(null), 3000);
      }
    } catch (error) {
      console.error('Error generating embedding:', error);
      setEmbeddingStatus('✗ Error generating embedding. Please try again.');
      setTimeout(() => setEmbeddingStatus(null), 3000);
    } finally {
      setGeneratingEmbedding(false);
    }
  };

  const handleGenerateAllEmbeddings = async () => {
    setGeneratingEmbedding(true);
    setEmbeddingStatus('Generating embeddings for all users... This may take a few minutes.');
    
    try {
      const result = await generateEmbeddingsForAllUsers();
      setEmbeddingStatus(`✓ Bulk generation complete: ${result.success} success, ${result.failed} failed out of ${result.total} users`);
      
      setTimeout(() => {
        setEmbeddingStatus(null);
        if (hasInitialized) {
          fetchMatches();
        }
      }, 3000);
    } catch (error) {
      console.error('Error in bulk embedding generation:', error);
      setEmbeddingStatus('✗ Error in bulk generation. Please check the console.');
      setTimeout(() => setEmbeddingStatus(null), 3000);
    } finally {
      setGeneratingEmbedding(false);
    }
  };

  // Show collapsed state initially
  if (!isExpanded) {
    return (
      <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <button
          onClick={handleToggleExpanded}
          className="w-full p-6 text-left hover:bg-gray-700/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold text-white mb-1">AI-Matched Mentors</h3>
              <p className="text-gray-400 text-sm">
                🤖 Get personalized mentor recommendations based on your profile and interests
              </p>
            </div>
            <div className="flex items-center text-gray-400">
              <span className="text-sm mr-2">Click to expand</span>
              <svg className="w-5 h-5 transform transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <button
          onClick={handleToggleExpanded}
          className="w-full p-4 text-left border-b border-gray-700 hover:bg-gray-700/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-white">AI-Matched Mentors</h3>
            <svg className="w-5 h-5 transform rotate-180 transition-transform text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <LoadingSpinner />
            <p className="text-white mt-4">Finding your perfect mentors...</p>
            <p className="text-gray-400 text-sm mt-1">⚡ Fast matching in progress</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <button
          onClick={handleToggleExpanded}
          className="w-full p-4 text-left border-b border-gray-700 hover:bg-gray-700/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-white">AI-Matched Mentors</h3>
            <svg className="w-5 h-5 transform rotate-180 transition-transform text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>
        <div className="p-6">
          <h4 className="text-lg font-semibold mb-3 text-white">Mentor Matching</h4>
          <div className="whitespace-pre-line text-sm mb-4 text-gray-400">{error}</div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleGenerateEmbedding}
              disabled={generatingEmbedding}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 disabled:opacity-50 text-white rounded-md transition flex items-center justify-center"
            >
              {generatingEmbedding ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Generating...
                </div>
              ) : (
                'Generate AI Profile'
              )}
            </button>
            
            <button
              onClick={handleGenerateAllEmbeddings}
              disabled={generatingEmbedding}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-800 disabled:bg-gray-900 disabled:opacity-50 text-white rounded-md transition text-sm"
            >
              Bulk Generate (Admin)
            </button>
          </div>
          
          {embeddingStatus && (
            <div className="mt-3 p-3 rounded border border-gray-700 text-sm text-gray-300" style={{ backgroundColor: 'rgb(25, 25, 27)' }}>
              {embeddingStatus}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
        <button
          onClick={handleToggleExpanded}
          className="w-full p-4 text-left border-b border-gray-700 hover:bg-gray-700/50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-white">AI-Matched Mentors</h3>
            <svg className="w-5 h-5 transform rotate-180 transition-transform text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>
        <div className="p-6">
          <h4 className="text-lg font-semibold mb-4 text-white">Matched Mentors</h4>
          
          <div className="flex flex-wrap gap-4 mb-4">
            <label className="flex items-center text-gray-400">
              <input
                type="checkbox"
                checked={filterLocation}
                onChange={() => setFilterLocation(!filterLocation)}
                className="mr-2 rounded"
              />
              <span>Same Location</span>
            </label>
            <label className="flex items-center text-gray-400">
              <input
                type="checkbox"
                checked={filterAvailability}
                onChange={() => setFilterAvailability(!filterAvailability)}
                className="mr-2 rounded"
              />
              <span>Matching Availability</span>
            </label>
          </div>
          
          <div className="mb-4">
            <p className="text-gray-400 mb-3">
              No matches found. The system uses fast matching based on your profile, skills, and interests. Try generating AI embeddings for more advanced matching.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleGenerateEmbedding}
                disabled={generatingEmbedding}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 disabled:opacity-50 text-white rounded-md transition flex items-center justify-center"
              >
                {generatingEmbedding ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Generating...
                  </div>
                ) : (
                  'Generate AI Profile'
                )}
              </button>
              
              <button
                onClick={handleGenerateAllEmbeddings}
                disabled={generatingEmbedding}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-800 disabled:bg-gray-900 disabled:opacity-50 text-white rounded-md transition text-sm"
              >
                Generate All Embeddings
              </button>
            </div>
          </div>
          
          {embeddingStatus && (
            <div className="mt-3 p-3 rounded border border-gray-700 text-sm text-gray-300" style={{ backgroundColor: 'rgb(25, 25, 27)' }}>
              {embeddingStatus}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-800" style={{ backgroundColor: 'rgb(30, 30, 32)' }}>
      <button
        onClick={handleToggleExpanded}
        className="w-full p-4 text-left border-b border-gray-700 hover:bg-gray-700/50 transition-colors"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold text-white">AI-Matched Mentors</h3>
            <div className="text-sm text-green-400 font-medium mt-1">
              ✓ {matches.length} matches found
              {matchingTime && (
                <span className="ml-2 text-xs text-gray-400">
                  ({matchingTime}ms)
                </span>
              )}
            </div>
          </div>
          <svg className="w-5 h-5 transform rotate-180 transition-transform text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
      
      <div className="p-6">
        <div className="flex flex-wrap gap-4 mb-6">
          <label className="flex items-center text-gray-400">
            <input
              type="checkbox"
              checked={filterLocation}
              onChange={() => setFilterLocation(!filterLocation)}
              className="mr-2 rounded"
            />
            <span>Same Location</span>
          </label>
          <label className="flex items-center text-gray-400">
            <input
              type="checkbox"
              checked={filterAvailability}
              onChange={() => setFilterAvailability(!filterAvailability)}
              className="mr-2 rounded"
            />
            <span>Matching Availability</span>
          </label>
          
          <button
            onClick={handleGenerateEmbedding}
            disabled={generatingEmbedding}
            className="ml-auto px-3 py-1 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 disabled:opacity-50 text-white rounded text-sm transition"
          >
            {generatingEmbedding ? 'Updating...' : 'Update AI Profile'}
          </button>
        </div>
        
        {embeddingStatus && (
          <div className="mb-6 p-3 rounded border border-gray-700 text-sm text-gray-300" style={{ backgroundColor: 'rgb(25, 25, 27)' }}>
            {embeddingStatus}
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {matches.map((match) => (
            <div 
              key={match.mentorId}
              className="rounded-lg shadow border border-gray-800 p-6 hover:shadow-lg transition-shadow"
              style={{ backgroundColor: 'rgb(30, 30, 32)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gray-900/50 border border-gray-700 rounded-full flex items-center justify-center">
                  <span className="text-gray-400 font-semibold text-lg">
                    {match.mentorName.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
                <div className={`px-2 py-1 rounded text-xs font-medium ${
                  match.similarity >= 0.7 ? 'bg-green-900/50 text-green-300 border border-green-700' :
                  match.similarity >= 0.5 ? 'bg-gray-700 text-gray-300 border border-gray-600' :
                  'bg-yellow-900/50 text-yellow-300 border border-yellow-700'
                }`}>
                  {Math.round(match.similarity * 100)}% Match
                </div>
              </div>
              
              <h4 className="text-lg font-semibold text-white mb-1">
                {match.mentorName}
              </h4>
              <p className="text-sm text-gray-400 mb-2">
                {match.branch} • {match.college}
              </p>
              
              {match.location && (
                <p className="text-sm text-gray-400 mb-2">
                  📍 {match.location}
                </p>
              )}
              
              {match.field_of_interest && (
                <p className="text-sm text-gray-400 mb-4">
                  🎯 {match.field_of_interest}
                </p>
              )}
              
              {match.skills && match.skills.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-gray-400 mb-2">Skills:</p>
                  <div className="flex flex-wrap gap-1">
                    {match.skills.slice(0, 3).map((skill, index) => (
                      <span 
                        key={index}
                        className="px-2 py-1 bg-gray-700/50 border border-gray-600 rounded text-xs text-gray-300"
                      >
                        {skill}
                      </span>
                    ))}
                    {match.skills.length > 3 && (
                      <span className="px-2 py-1 text-xs text-gray-400">
                        +{match.skills.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              )}
              
              <button
                onClick={() => onSelectMentor(match.mentorId)}
                className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 transition-colors"
              >
                Request Mentorship
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AIMatchedMentors;
