import React, { useEffect, useMemo, useState } from "react";
import {
  Trophy,
  Crown,
  Medal,
  Award,
  Star,
  Flame,
} from "lucide-react";

import {
  DashboardLayout,
  DashboardSidebar,
  DashboardHeader,
  DashboardMainContent,
  DashboardContent,
} from "../../components/layout";
import { alumniSidebarItems } from "../../constants/sidebarItems";
import {
  getOverallLeaders,
  getTopMentors,
  getBlogCreators,
  type LeaderboardEntry,
} from "../../services/leaderboardService";

type Leader = {
  id: string;
  name: string;
  avatar: string; // initials for now
  points: number;
  badges: string[]; // simple badge names
};

function mapEntry(e: LeaderboardEntry): Leader {
  return {
    id: e.id,
    name: e.name,
    avatar: e.initials || (e.name || "U").slice(0, 2).toUpperCase(),
    points: e.points,
    badges: e.badges || [],
  };
}

const rankColors = [
  "from-yellow-400 to-yellow-600",
  "from-gray-300 to-gray-500",
  "from-amber-500 to-amber-700",
];
const ringColors = ["ring-yellow-500", "ring-gray-400", "ring-amber-600"];

const Section: React.FC<{
  title: string;
  icon: React.ReactNode;
  leaders: Leader[];
}> = ({ title, icon, leaders }) => {
  const maxPoints = leaders.length
    ? Math.max(...leaders.map((l) => l.points))
    : 1;
  return (
    <div
      className="rounded-xl border border-gray-800 p-6"
      style={{ backgroundColor: "rgb(30, 30, 32)" }}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {icon}
          <h3 className="text-xl font-semibold text-white">{title}</h3>
        </div>
        <div className="text-xs text-gray-400">Updated just now</div>
      </div>
      <div className="space-y-4">
        {leaders.map((leader, idx) => {
          const progress = Math.round((leader.points / maxPoints) * 100);
          const isTop3 = idx < 3;
          return (
            <div
              key={leader.id}
              className={`flex items-center gap-4 rounded-lg p-4 border border-gray-800 ${
                isTop3
                  ? "bg-gradient-to-r " +
                    (idx === 0 ? "from-yellow-500/10 to-transparent" : "")
                  : ""
              }`}
            >
              <div
                className={`relative w-12 h-12 flex items-center justify-center rounded-full bg-gray-700 text-white font-bold ring-2 ${
                  isTop3 ? ringColors[idx] : "ring-gray-700"
                }`}
              >
                {leader.avatar}
                {isTop3 && (
                  <span className="absolute -top-2 -right-2 grid place-items-center w-6 h-6 rounded-full bg-gray-900 border border-gray-700">
                    {idx === 0 ? (
                      <Crown className="w-4 h-4 text-yellow-400" />
                    ) : idx === 1 ? (
                      <Medal className="w-4 h-4 text-gray-300" />
                    ) : (
                      <Award className="w-4 h-4 text-amber-500" />
                    )}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="truncate text-white font-medium">
                    {leader.name}
                  </div>
                  <div className="text-white font-semibold">
                    {leader.points} pts
                  </div>
                </div>
                <div className="mt-2 w-full h-2 rounded-full bg-gray-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {leader.badges.map((b, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 text-xs rounded-full bg-gray-800 border border-gray-700 text-gray-300"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
              <button className="px-3 py-2 text-xs rounded-lg border border-gray-700 hover:bg-gray-700 text-white">
                View Profile
              </button>
            </div>
          );
        })}
        {!leaders.length && (
          <div className="text-gray-400 text-sm">
            No data yet. Contributions will appear here.
          </div>
        )}
      </div>
    </div>
  );
};

const LeaderboardPage: React.FC = () => {
  const sidebarItems = alumniSidebarItems.map((item) =>
    item.href === "/alumni/leaderboard" ? { ...item, isActive: true } : item
  );

  const [overall, setOverall] = useState<Leader[]>([]);
  const [mentors, setMentors] = useState<Leader[]>([]);
  const [blogs, setBlogs] = useState<Leader[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [o, m, b] = await Promise.all([
          getOverallLeaders(10),
          getTopMentors(10),
          getBlogCreators(10),
        ]);
        if (cancelled) return;
        setOverall(o.map(mapEntry));
        setMentors(m.map(mapEntry));
        setBlogs(b.map(mapEntry));
      } catch (e) {
        console.error("Failed to load leaderboard", e);
        if (!cancelled)
          setError("Unable to load leaderboard. Showing empty state.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Close profile dropdown when clicking outside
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

  const top3 = useMemo(() => overall.slice(0, 3), [overall]);

  return (
    <DashboardLayout>
      <DashboardSidebar
        items={sidebarItems}
        isCollapsed={false}
        onToggleCollapse={() => {}}
      />
      <DashboardMainContent>
        <DashboardHeader
          title="Alumni Leaderboard"
          subtitle={`Track top contributors and level up!`}
          isProfileOpen={isProfileOpen}
          onToggleProfile={() => setIsProfileOpen(!isProfileOpen)}
        />
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-red-700 bg-red-900/30 text-red-200 px-4 py-3 text-sm">
              <strong>Error:</strong> {error}
              <br />
              <small className="text-gray-400 mt-1 block">
                Check the browser console for detailed debugging information.
              </small>
            </div>
          )}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 animate-pulse">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-xl p-5 border border-gray-800 bg-gray-800/40 h-24"
                />
              ))}
            </div>
          )}
          {/* Highlight Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {top3.map((l, i) => (
              <div
                key={l.id}
                className={`rounded-xl p-5 border border-gray-800 bg-gradient-to-br ${rankColors[i]} text-gray-900`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-white/80 text-gray-900 font-bold grid place-items-center">
                    {l.avatar}
                  </div>
                  <div>
                    <div className="text-lg font-semibold">{l.name}</div>
                    <div className="text-sm opacity-80">{l.points} pts</div>
                  </div>
                </div>
              </div>
            ))}
            {!top3.length && !loading && (
              <div className="col-span-1 md:col-span-3 text-gray-400 text-sm">
                <div className="text-center py-8">
                  <p className="text-lg mb-2">No leaders yet!</p>
                  <p className="text-sm">This could mean:</p>
                  <ul className="text-xs mt-2 space-y-1 text-left max-w-md mx-auto">
                    <li>• No alumni users found in database</li>
                    <li>• No activity data (posts, mentorships, events) yet</li>
                    <li>• Database connection issues</li>
                  </ul>
                  <p className="text-xs mt-4 text-blue-400">
                    Check browser console for detailed debugging logs
                  </p>
                </div>
              </div>
            )}
          </div>

          <DashboardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Section
                title="Overall Leaders"
                icon={<Trophy className="w-6 h-6 text-yellow-400" />}
                leaders={overall}
              />
              <Section
                title="Top Mentors"
                icon={<Star className="w-6 h-6 text-indigo-400" />}
                leaders={mentors}
              />
              <Section
                title="Blog Creators"
                icon={<Flame className="w-6 h-6 text-orange-400" />}
                leaders={blogs}
              />
            </div>
          </DashboardContent>
        </div>
      </DashboardMainContent>
    </DashboardLayout>
  );
};

export default LeaderboardPage;
