import React, { useEffect, useRef } from 'react';

interface ParticleBackgroundProps {
  particleCount?: number;
  className?: string;
}

const ParticleBackground: React.FC<ParticleBackgroundProps> = ({ 
  particleCount = 60, 
  className = "" 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const styleTagRef = useRef<HTMLStyleElement | null>(null);

  const randomRange = (min: number, max: number): number => {
    return Math.random() * (max - min) + min;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Create a single style tag for all dynamic keyframes
    const styleTag = document.createElement('style');
    document.head.appendChild(styleTag);
    styleTagRef.current = styleTag;
    const styleSheet = styleTag.sheet;

    if (!styleSheet) return;

    // Clear any existing particles to prevent duplication on re-render
    container.innerHTML = '';

    for (let i = 0; i < particleCount; i++) {
      const particle = document.createElement('div');
      particle.className = 'particle';

      // Set random size
      const size = randomRange(2, 5);
      particle.style.width = `${size}px`;
      particle.style.height = `${size}px`;

      // Set random initial position
      particle.style.top = `${randomRange(5, 95)}vh`;
      particle.style.left = `${randomRange(5, 95)}vw`;

      // Create a unique animation name for each particle
      const animationName = `moveParticle-${i}`;

      // Create a more dynamic, drifting keyframe
      const keyframes = `
        @keyframes ${animationName} {
          0% {
            transform: translate(${randomRange(-10, 10)}vw, ${randomRange(-10, 10)}vh);
          }
          50% {
            transform: translate(${randomRange(-10, 10)}vw, ${randomRange(-10, 10)}vh);
          }
          100% {
            transform: translate(${randomRange(-10, 10)}vw, ${randomRange(-10, 10)}vh);
          }
        }
      `;

      // Add the new keyframe rule to our style sheet
      try {
        styleSheet.insertRule(keyframes, styleSheet.cssRules.length);
      } catch (error) {
        console.warn('Failed to insert keyframe rule:', error);
      }

      // Set random durations and delays for a more natural feel
      const moveDuration = randomRange(15, 30);
      const blinkDuration = randomRange(4, 8);
      const delay = randomRange(0, 15);

      // Apply the animations
      particle.style.animation = `
        ${animationName} ${moveDuration}s ease-in-out infinite alternate,
        fade ${blinkDuration}s ease-in-out infinite
      `;
      particle.style.animationDelay = `${delay}s`;

      container.appendChild(particle);
    }

    // Cleanup function to remove the style tag when the component unmounts
    return () => {
      if (styleTagRef.current) {
        document.head.removeChild(styleTagRef.current);
        styleTagRef.current = null;
      }
    };
  }, [particleCount]);

  return (
    <>
      {/* Static styles can remain here */}
      <style>
        {`
          .particle {
            position: absolute;
            border-radius: 50%;
            background: white;
            opacity: 0;
            pointer-events: none; /* Ensure particles don't block clicks */
          }

          /* A smoother fade effect instead of a harsh blink */
          @keyframes fade {
            0%, 100% { opacity: 0; }
            50% { opacity: 0.8; }
          }
        `}
      </style>
      <div 
        ref={containerRef}
        className={`fixed inset-0 pointer-events-none overflow-hidden ${className}`}
        style={{
          height: '100vh',
          width: '100vw',
          zIndex: 1, // Set to -1 to ensure it's in the background
        }}
      />
    </>
  );
};

export default ParticleBackground;