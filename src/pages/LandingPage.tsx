import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Users, GraduationCap, BookOpen, TrendingUp, Network, MessageSquare, Award, Briefcase, Target, Lightbulb } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ParticleBackground from '../components/ParticleBackground';
import Masonry from '../components/Masonry';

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

const LandingPage: React.FC = () => {
  const pinContainerRef = useRef<HTMLDivElement>(null);
  const masonryRef = useRef<HTMLDivElement>(null);
  const [masonryVisible, setMasonryVisible] = useState(false);
  
  const [videoContainerStyle, setVideoContainerStyle] = useState<React.CSSProperties>({
    width: '95vw',
    height: '83vh',
    borderRadius: '24px',
  });

  const [scrollingTextStyle, setScrollingTextStyle] = useState<React.CSSProperties>({
    transform: 'translateY(100vh)',
  });

  useEffect(() => {
    const handleScroll = () => {
      const pinContainer = pinContainerRef.current;
      const masonryContainer = masonryRef.current;
      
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
      if (progress > textScrollStartProgress && progress < 0.9) {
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

      setVideoContainerStyle(newVideoStyles);
      setScrollingTextStyle(newTextStyles);

      // Check masonry visibility
      if (masonryContainer && !masonryVisible) {
        const rect = masonryContainer.getBoundingClientRect();
        const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
        if (isVisible) {
          setMasonryVisible(true);
        }
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [masonryVisible]);

  const features = [
    { 
      id: "1",
      icon: <Users className="w-6 h-6" />, 
      title: "Network Building", 
      description: "Connect with peers.",
      height: 140
    },
    { 
      id: "2",
      icon: <GraduationCap className="w-8 h-8" />, 
      title: "Mentorship", 
      description: "Get personalized guidance from experienced alumni who have walked the same path. Whether you're navigating career choices, academic challenges, or professional growth, our mentors provide invaluable insights and support throughout your journey.",
      height: 420
    },
    { 
      id: "3",
      icon: <BookOpen className="w-6 h-6" />, 
      title: "Knowledge Sharing", 
      description: "Share resources.",
      height: 120
    },
    { 
      id: "4",
      icon: <TrendingUp className="w-7 h-7" />, 
      title: "Career Growth", 
      description: "Accelerate your professional journey with exclusive opportunities.",
      height: 200
    },
    { 
      id: "5",
      icon: <Network className="w-8 h-8" />, 
      title: "Alumni Network", 
      description: "Connect with successful alumni working in Fortune 500 companies, startups, and leading organizations worldwide. Leverage their expertise and expand your professional circle through meaningful connections.",
      height: 360
    },
    { 
      id: "6",
      icon: <MessageSquare className="w-6 h-6" />, 
      title: "Forums", 
      description: "Join discussions.",
      height: 110
    },
    { 
      id: "7",
      icon: <Award className="w-7 h-7" />, 
      title: "Recognition", 
      description: "Showcase your achievements and get recognized by peers.",
      height: 180
    },
    { 
      id: "8",
      icon: <Briefcase className="w-8 h-8" />, 
      title: "Job Portal", 
      description: "Access exclusive job opportunities posted directly by alumni and partner companies. Get referrals and insider information about openings in your field of expertise.",
      height: 320
    },
    { 
      id: "9",
      icon: <Target className="w-7 h-7" />, 
      title: "Goal Tracking", 
      description: "Set and monitor your academic milestones.",
      height: 160
    },
    { 
      id: "10",
      icon: <Lightbulb className="w-8 h-8" />, 
      title: "Innovation Hub", 
      description: "Collaborate on cutting-edge projects, share innovative ideas, and get valuable feedback from a community of creative minds and industry experts who understand the challenges of modern innovation.",
      height: 380
    },
    { 
      id: "11",
      icon: <Users className="w-6 h-6" />, 
      title: "Events", 
      description: "Join networking events.",
      height: 130
    },
    { 
      id: "12",
      icon: <BookOpen className="w-7 h-7" />, 
      title: "Resources", 
      description: "Access curated learning materials and industry insights.",
      height: 190
    }
  ];

  return (
    <div className="bg-black text-white relative min-h-screen">
      <ParticleBackground particleCount={80} className="z-0" />
      <div className="relative z-10">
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
                  className="relative overflow-hidden border-2 border-gray-800 shadow-2xl shadow-blue-500/20"
                  style={videoContainerStyle}
              >
                  <div className="absolute inset-0 bg-black z-10">
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl animate-pulse"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-400/8 rounded-full blur-2xl animate-pulse delay-1000"></div>
                  </div>
                  
                  <video
                      className="relative z-20 w-full h-full object-cover"
                      autoPlay muted loop playsInline
                      preload="metadata"
                  >
                      <source src="https://res.cloudinary.com/dkmxh7lp5/video/upload/q_auto:low,f_auto,w_1920/v1759939808/VN20251008_190806_uqec27.mp4" type="video/mp4" />
                      Your browser does not support the video tag.
                  </video>

                  <div className="absolute inset-0 z-30">
                      <div style={scrollingTextStyle}>
                          <div className="h-screen flex items-center justify-center text-center px-8">
                              <div>
                                  <h2 className="text-4xl md:text-6xl font-bold mb-6 text-black">{firstText.title}</h2>
                                  <p className="text-xl md:text-2xl text-black max-w-4xl mx-auto leading-relaxed">{firstText.description}</p>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
        </section>

        <section className="py-20 relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className={`text-center mb-16 transition-all duration-1000 ${masonryVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
                  <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Why Choose BridgeLink?</h2>
                  <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                      A comprehensive platform designed to bridge the gap between students and alumni, fostering meaningful connections and professional growth.
                  </p>
              </div>
              <div ref={masonryRef} className={`h-[1000px] transition-all duration-1200 ${masonryVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-12 scale-95'}`}>
                  <Masonry
                    items={features}
                    ease="power3.out"
                    duration={0.6}
                    stagger={0.08}
                    animateFrom="bottom"
                    scaleOnHover={true}
                    hoverScale={1.02}
                    blurToFocus={false}
                  />
              </div>
          </div>
        </section>

        <section className="pb-20 relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">What Our Community Says</h2>
              <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                Hear from students and alumni who have transformed their careers through BridgeLink
              </p>
            </div>
            
            <div className="space-y-4 overflow-hidden relative">
              {/* Left fade overlay */}
              <div className="absolute left-0 top-0 w-32 h-full bg-gradient-to-r from-black via-black/80 to-transparent z-10 pointer-events-none"></div>
              {/* Right fade overlay */}
              <div className="absolute right-0 top-0 w-32 h-full bg-gradient-to-l from-black via-black/80 to-transparent z-10 pointer-events-none"></div>
              
              {/* Row 1 - Circular motion left to right */}
              <div className="animate-carousel-right">
                <div className="flex gap-6 w-max">
                  {/* Duplicate cards for seamless loop */}
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Everything about this is next level: the components, the registry, dynamic items, and super dev-friendly component library."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        S
                      </div>
                      <span className="text-gray-400 text-xs">@shadcn</span>
                    </div>
                  </div>
                  
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Really impressed by BridgeLink. Check it out. The networking effect is amazing and mentorship opportunities are incredible."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        M
                      </div>
                      <span className="text-gray-400 text-xs">@makwanadeepam</span>
                    </div>
                  </div>

                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "BridgeLink connects students with industry professionals seamlessly. The platform design is intuitive and user-friendly."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        A
                      </div>
                      <span className="text-gray-400 text-xs">@alexdev</span>
                    </div>
                  </div>

                  {/* Duplicate for seamless loop */}
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Everything about this is next level: the components, the registry, dynamic items, and super dev-friendly component library."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        S
                      </div>
                      <span className="text-gray-400 text-xs">@shadcn</span>
                    </div>
                  </div>
                  
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Really impressed by BridgeLink. Check it out. The networking effect is amazing and mentorship opportunities are incredible."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        M
                      </div>
                      <span className="text-gray-400 text-xs">@makwanadeepam</span>
                    </div>
                  </div>

                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "BridgeLink connects students with industry professionals seamlessly. The platform design is intuitive and user-friendly."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        A
                      </div>
                      <span className="text-gray-400 text-xs">@alexdev</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2 - Circular motion right to left */}
              <div className="animate-carousel-left">
                <div className="flex gap-6 w-max">
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Just discovered BridgeLink - minimal, clean, and super dev-friendly alumni network. Perfect for connecting students."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        D
                      </div>
                      <span className="text-gray-400 text-xs">@skyley_dmg</span>
                    </div>
                  </div>
                  
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "BridgeLink is the coolest alumni network I've seen. The mentorship connections and career opportunities are well designed."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        C
                      </div>
                      <span className="text-gray-400 text-xs">@codegra_rt_coffee</span>
                    </div>
                  </div>

                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "The job portal feature is incredible. Found my dream internship through alumni connections on BridgeLink."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-pink-500 to-rose-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        S
                      </div>
                      <span className="text-gray-400 text-xs">@sarah_tech</span>
                    </div>
                  </div>

                  {/* Duplicate for seamless loop */}
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Just discovered BridgeLink - minimal, clean, and super dev-friendly alumni network. Perfect for connecting students."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        D
                      </div>
                      <span className="text-gray-400 text-xs">@skyley_dmg</span>
                    </div>
                  </div>
                  
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "BridgeLink is the coolest alumni network I've seen. The mentorship connections and career opportunities are well designed."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        C
                      </div>
                      <span className="text-gray-400 text-xs">@codegra_rt_coffee</span>
                    </div>
                  </div>

                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "The job portal feature is incredible. Found my dream internship through alumni connections on BridgeLink."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-pink-500 to-rose-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        S
                      </div>
                      <span className="text-gray-400 text-xs">@sarah_tech</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 3 - Circular motion left to right */}
              <div className="animate-carousel-right">
                <div className="flex gap-6 w-max">
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Have you heard of BridgeLink? The platform has lovingly put together networking tools and career guidance that's super easy to use."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        D
                      </div>
                      <span className="text-gray-400 text-xs">@DIYDevs</span>
                    </div>
                  </div>
                  
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "BridgeLink has got to be the most comprehensive alumni platform I have seen. The community engagement features are outstanding."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        G
                      </div>
                      <span className="text-gray-400 text-xs">@GibsonMurray</span>
                    </div>
                  </div>

                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Amazing platform for professional growth. The mentorship program helped me transition into my current role successfully."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        R
                      </div>
                      <span className="text-gray-400 text-xs">@rahul_dev</span>
                    </div>
                  </div>

                  {/* Duplicate for seamless loop */}
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Have you heard of BridgeLink? The platform has lovingly put together networking tools and career guidance that's super easy to use."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        D
                      </div>
                      <span className="text-gray-400 text-xs">@DIYDevs</span>
                    </div>
                  </div>
                  
                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "BridgeLink has got to be the most comprehensive alumni platform I have seen. The community engagement features are outstanding."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        G
                      </div>
                      <span className="text-gray-400 text-xs">@GibsonMurray</span>
                    </div>
                  </div>

                  <div className="bg-gray-900/50 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 hover:bg-gray-800/50 transition-all duration-300 w-80">
                    <p className="text-gray-300 mb-4 leading-relaxed text-sm">
                      "Amazing platform for professional growth. The mentorship program helped me transition into my current role successfully."
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                        R
                      </div>
                      <span className="text-gray-400 text-xs">@rahul_dev</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <style>{`
              @keyframes carousel-right {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
              }
              
              @keyframes carousel-left {
                0% { transform: translateX(-50%); }
                100% { transform: translateX(0); }
              }
              
              .animate-carousel-right {
                animation: carousel-right 30s linear infinite;
              }
              
              .animate-carousel-left {
                animation: carousel-left 30s linear infinite;
              }
            `}</style>

            {/* CTA Section */}
            <div className="text-center mt-16">
              <h3 className="text-3xl font-bold text-white mb-4">Ready to Join Our Community?</h3>
              <p className="text-xl text-gray-300 mb-8">Connect with thousands of students and alumni building their professional networks.</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/signup?role=student" className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white font-semibold py-3 px-6 rounded-xl border border-gray-400/30 transition-all duration-300 shadow-lg">Join as Student</Link>
                <Link to="/signup?role=alumni" className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white font-semibold py-3 px-6 rounded-xl border border-gray-400/30 transition-all duration-300 shadow-lg">Join as Alumni</Link>
              </div>
            </div>
          </div>
        </section>

        <Footer />
      </div>
    </div>
  );
};

export default LandingPage;