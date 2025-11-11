/**
 * Console filter utility to reduce noise from browser extensions
 * This helps filter out common extension-related errors that aren't related to our app
 */

// Store original console methods
const originalError = console.error;
const originalWarn = console.warn;

// List of patterns to filter out (browser extension related)
const FILTER_PATTERNS = [
  /content_script\.js/,
  /background\.js/,
  /Cannot read properties of null \(reading 'deref'\)/,
  /FrameDoesNotExistError/,
  /Extension context invalidated/,
  /chrome-extension:/,
  /moz-extension:/
];

// Function to check if a message should be filtered
const shouldFilter = (message: string): boolean => {
  return FILTER_PATTERNS.some(pattern => pattern.test(message));
};

// Enhanced console.error that filters extension noise
console.error = (...args: unknown[]) => {
  const message = args.join(' ');
  
  // Only filter in production or if explicitly enabled
  if (import.meta.env.PROD || import.meta.env.VITE_FILTER_CONSOLE === 'true') {
    if (shouldFilter(message)) {
      return; // Don't log extension-related errors
    }
  }
  
  originalError.apply(console, args);
};

// Enhanced console.warn that filters extension noise
console.warn = (...args: unknown[]) => {
  const message = args.join(' ');
  
  // Only filter in production or if explicitly enabled
  if (import.meta.env.PROD || import.meta.env.VITE_FILTER_CONSOLE === 'true') {
    if (shouldFilter(message)) {
      return; // Don't log extension-related warnings
    }
  }
  
  originalWarn.apply(console, args);
};

// Export utility functions for manual filtering if needed
export const filterConsoleNoise = {
  enable: () => {
    // Already enabled by default when this module is imported
  },
  disable: () => {
    console.error = originalError;
    console.warn = originalWarn;
  },
  shouldFilter,
  originalError,
  originalWarn
};

export default filterConsoleNoise;
