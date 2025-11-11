import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Users, GraduationCap, BookOpen, TrendingUp } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

const LandingPage: React.FC = () => {
  const pinContainerRef = useRef<HTMLDivElement>(null);
  
  const [videoContainerStyle, setVideoContainerStyle] = useState<React.CSSProperties>({
    width: '95vw',
    height: '83vh',
    borderRadius: '24px',
  });

  const [scrollingTextStyle, setScrollingTextStyle] = useState<React.CSSProperties>({
    transform: 'translateY(100vh)',
  });

  const scrollTexts = [
    {
      title: "Connect with Alumni",
      description: "Build meaningful connections with successful alumni from your branch and get career guidance."
    },
    {
      title: "Mentor Students", 
      description: "Share your experience and help current students navigate their academic and career journey."
    },
    {
      title: "Manage Your Branch",
      description: "Admin tools to manage students and alumni, track engagement, and foster community growth."
    }
  ];

  const firstText = scrollTexts[0] || { title: "Welcome", description: "Discover our platform."};

  useEffect(() => {
    const handleScroll = () => {
      const pinContainer = pinContainerRef.current;
      if (!pinContainer) return;

      const scrollY = window.scrollY;
      const pinStart = pinContainer.offsetTop;
      const pinDuration = pinContainer.offsetHeight - window.innerHeight;

      if (scrollY < pinStart) {
        setVideoContainerStyle({
          width: '95vw',
          height: '83vh',
          borderRadius: '24px',
        });
        setScrollingTextStyle({ transform: 'translateY(100vh)', opacity: 0 });
        return;
      }

      const progress = Math.max(0, Math.min(1, (scrollY - pinStart) / pinDuration));

      const expansionProgress = Math.min(progress / 0.1, 1);
      const width = 95 + 5 * expansionProgress;
      const height = 83 + 17 * expansionProgress;
      const borderRadius = 24 * (1 - expansionProgress);
      const newVideoStyles: React.CSSProperties = {
          width: `${width}vw`,
          height: `${height}vh`,
          borderRadius: `${borderRadius}px`,
      };
      
      const textScrollStartProgress = 0.1;
      const textScrollDuration = 0.6;
      let newTextStyles: React.CSSProperties = {};

      if (progress > textScrollStartProgress && progress < 0.9) { // End text scroll a bit earlier
          const textProgress = Math.min((progress - textScrollStartProgress) / textScrollDuration, 1);
          
          const textTranslateY = 100 - (textProgress * 200);
          const textOpacity = 1 - Math.abs(textProgress - 0.5) * 2;
          
          newTextStyles = {
              transform: `translateY(${textTranslateY}vh)`,
              opacity: textOpacity,
          };
      } else {
        newTextStyles = { transform: 'translateY(100vh)', opacity: 0 };
      }

      // FIX: The section that created the fade/scale animation has been removed.
      // Now the video will remain fully visible at the end of the scroll.

      setVideoContainerStyle(newVideoStyles);
      setScrollingTextStyle(newTextStyles);
    };

    handleScroll();

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [firstText]);

  const features = [
    { icon: <Users className="w-8 h-8" />, title: "Network Building", description: "Connect with peers and alumni across different batches and branches." },
    { icon: <GraduationCap className="w-8 h-8" />, title: "Mentorship", description: "Get guidance from experienced alumni or mentor current students." },
    { icon: <BookOpen className="w-8 h-8" />, title: "Knowledge Sharing", description: "Share resources, experiences, and insights within your community." },
    { icon: <TrendingUp className="w-8 h-8" />, title: "Career Growth", description: "Access job opportunities, internships, and career development resources." }
  ];

  return (
    <div className="bg-black text-white">
      <Header />
      
      <section className="relative text-center px-4 pt-32 pb-16">
        <h1 className="text-5xl md:text-7xl font-bold mb-6">Bridge the Gap</h1>
        <p className="text-xl text-gray-300 max-w-3xl mx-auto">
          Connect students and alumni in a seamless networking platform
        </p>
      </section>
      
      <section ref={pinContainerRef} style={{ height: '300vh' }}>
        <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
            <div 
                className="relative overflow-hidden border-2 border-blue-500/30 shadow-2xl shadow-blue-500/20"
                style={videoContainerStyle}
            >
                <div className="absolute inset-0 bg-black z-10">
                  <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl animate-pulse"></div>
                  <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-400/8 rounded-full blur-2xl animate-pulse delay-1000"></div>
                </div>
                
                <video
                    className="relative z-20 w-full h-full object-cover"
                    autoPlay muted loop playsInline
                >
                    <source src="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4" type="video/mp4" />
                </video>

                <div className="absolute inset-0 z-30">
                    <div style={scrollingTextStyle}>
                        <div className="h-screen flex items-center justify-center text-center px-8">
                            <div>
                                <h2 className="text-4xl md:text-6xl font-bold mb-6 text-white">{firstText.title}</h2>
                                <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">{firstText.description}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </section>

      <section className="py-20 bg-black relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
                <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Why Choose BridgeLink?</h2>
                <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                    A comprehensive platform designed to bridge the gap between students and alumni, fostering meaningful connections and professional growth.
                </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {features.map((feature, index) => (
                    <div key={index} className="bg-white/5 backdrop-blur-xl border border-gray-400/25 rounded-3xl p-10 text-center group transition-all duration-300 hover:scale-105 hover:bg-white/10">
                        <div className="text-blue-400 mb-6 flex justify-center group-hover:text-blue-300 transition-colors">{feature.icon}</div>
                        <h3 className="text-xl font-semibold text-white mb-4">{feature.title}</h3>
                        <p className="text-gray-300 leading-relaxed">{feature.description}</p>
                    </div>
                ))}
            </div>
        </div>
      </section>

      <section className="py-20 bg-black relative">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Ready to Get Started?</h2>
            <p className="text-xl text-gray-300 mb-8">Join thousands of students and alumni who are already building their professional networks.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/signup?role=student" className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white font-semibold py-3 px-6 rounded-xl border border-gray-400/30 transition-all duration-300 shadow-lg">Join as Student</Link>
                <Link to="/signup?role=alumni" className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white font-semibold py-3 px-6 rounded-xl border border-gray-400/30 transition-all duration-300 shadow-lg">Join as Alumni</Link>
            </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;