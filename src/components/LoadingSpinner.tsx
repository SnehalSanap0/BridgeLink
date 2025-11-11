import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  color?: 'blue' | 'gray' | 'white';
  fullScreen?: boolean;
  background?: 'transparent' | 'dark' | 'light';
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 'md', 
  color = 'white',
  fullScreen = true,
  background = 'transparent'
}) => {
  const sizeClasses = {
    sm: 'h-6 w-6',
    md: 'h-12 w-12', 
    lg: 'h-16 w-16'
  };

  const colorClasses = {
    blue: 'border-blue-500',
    gray: 'border-gray-400',
    white: 'border-white'
  };

  const backgroundClasses = {
    transparent: '',
    dark: 'bg-gray-900',
    light: 'bg-white'
  };

  const containerClasses = fullScreen 
    ? `flex items-center justify-center min-h-screen ${backgroundClasses[background]}`
    : `flex items-center justify-center py-12 ${backgroundClasses[background]}`;

  return (
    <div className={containerClasses}>
      <div className={`animate-spin rounded-full border-b-2 ${sizeClasses[size]} ${colorClasses[color]}`}></div>
    </div>
  );
};

export default LoadingSpinner;

