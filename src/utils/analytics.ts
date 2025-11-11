// Google Analytics utility functions
declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
  }
}

// Track custom events
export const trackEvent = (eventName: string, parameters?: Record<string, unknown>) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', eventName, parameters);
  }
};

// Track page views (for SPA navigation)
export const trackPageView = (page_title: string, page_location: string) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('config', import.meta.env.VITE_GA_MEASUREMENT_ID, {
      page_title,
      page_location,
    });
  }
};

// Track user actions specific to BridgeLink
export const trackBridgeLinkEvent = {
  // User registration
  userSignup: (userType: 'student' | 'alumni' | 'admin') => {
    trackEvent('sign_up', {
      method: 'email',
      user_type: userType,
    });
  },

  // Mentorship actions
  mentorshipRequest: () => {
    trackEvent('mentorship_request_sent');
  },

  mentorshipAccepted: () => {
    trackEvent('mentorship_accepted');
  },

  // Job interactions
  jobView: (jobTitle: string) => {
    trackEvent('job_view', {
      job_title: jobTitle,
    });
  },

  jobApplication: (jobTitle: string) => {
    trackEvent('job_application', {
      job_title: jobTitle,
    });
  },

  // Event interactions
  eventRegistration: (eventTitle: string) => {
    trackEvent('event_registration', {
      event_title: eventTitle,
    });
  },

  // Social interactions
  postCreated: () => {
    trackEvent('post_created');
  },

  postLiked: () => {
    trackEvent('post_liked');
  },
};
