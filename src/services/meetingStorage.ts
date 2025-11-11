// Simple mock API using localStorage to store and fetch meeting room IDs
// Keys used:
// - 'latestMeetingRoom': string | null
// - 'meetingHistory': string[]

export type MeetingRecord = {
  roomId: string;
  createdAt: number; // epoch ms
  createdBy?: string; // optional uid/email
};

const LATEST_KEY = 'latestMeetingRoom';
const HISTORY_KEY = 'meetingHistory';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveLatestRoom(roomId: string) {
  try {
    localStorage.setItem(LATEST_KEY, roomId);
  } catch {}
}

export function getLatestRoom(): string | null {
  try {
    return localStorage.getItem(LATEST_KEY);
  } catch {
    return null;
  }
}

export function addMeetingToHistory(record: MeetingRecord) {
  try {
    const history = safeParse<MeetingRecord[]>(localStorage.getItem(HISTORY_KEY), []);
    history.unshift(record);
    // keep last 20
    const trimmed = history.slice(0, 20);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  } catch {}
}

export function getMeetingHistory(): MeetingRecord[] {
  try {
    return safeParse<MeetingRecord[]>(localStorage.getItem(HISTORY_KEY), []);
  } catch {
    return [];
  }
}

export function generateRoomId(prefix = 'bl'): string {
  const base = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36).slice(-4);
  return `${prefix}-${base}${ts}`;
}
