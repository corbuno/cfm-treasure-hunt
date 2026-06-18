const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...getHeaders(), ...options.headers as Record<string, string> },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// Auth
export function setAdminToken(password: string) {
  logout(); // Clear any previous session
  localStorage.setItem('token', `admin:${password}`);
  localStorage.setItem('role', 'admin');
}

export function setTeamToken(token: string, teamId: string, teamName?: string) {
  logout(); // Clear any previous session
  localStorage.setItem('token', token);
  localStorage.setItem('teamId', teamId);
  localStorage.setItem('role', 'team');
  if (teamName) localStorage.setItem('teamName', teamName);
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('teamId');
  localStorage.removeItem('teamName');
  localStorage.removeItem('role');
}

export function getRole(): 'admin' | 'team' | null {
  return localStorage.getItem('role') as 'admin' | 'team' | null;
}

export function getTeamId(): string | null {
  return localStorage.getItem('teamId');
}

export function getTeamName(): string | null {
  return localStorage.getItem('teamName');
}

export function isLoggedIn(): boolean {
  return !!localStorage.getItem('token');
}

// Events
export const events = {
  list: () => request<Event[]>('/events'),
  get: (id: string) => request<Event>(`/events/${id}`),
  create: (data: { name: string; description?: string }) => request<Event>('/events', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Event>) => request<Event>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/events/${id}`, { method: 'DELETE' }),
};

// Teams
export const teams = {
  adminLogin: (password: string) =>
    request<{ token: string; role: string }>('/teams/admin-login', { method: 'POST', body: JSON.stringify({ password }) }),
  register: (data: { username: string; password: string; name: string; company: string; department?: string; description?: string }) =>
    request<{ teamId: string; token: string; name: string }>('/teams/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { username: string; password: string }) =>
    request<{ teamId: string; token: string; name: string }>('/teams/login', { method: 'POST', body: JSON.stringify(data) }),
  joinEvent: (eventId: string) =>
    request<void>('/teams/join-event', { method: 'POST', body: JSON.stringify({ eventId }) }),
  me: () => request<Team>('/teams/me'),
  updateProfile: (data: { name?: string; company?: string; department?: string; description?: string; monthlySpendings?: number }) =>
    request<Team>('/teams/me', { method: 'PUT', body: JSON.stringify(data) }),
};

// Treasures
export const treasures = {
  list: () => request<Treasure[]>('/treasures'),
  get: (id: string) => request<Treasure>(`/treasures/${id}`),
  create: (data: Omit<Treasure, 'treasureId' | 'teamId' | 'points' | 'createdAt'>) =>
    request<Treasure>('/treasures', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<Treasure>) =>
    request<Treasure>(`/treasures/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => request<void>(`/treasures/${id}`, { method: 'DELETE' }),
};

// Leaderboard
export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  totalEstimatedSavings?: number;
  treasures?: (Treasure & { teamName: string; estimatedSavings?: number })[];
}

export const leaderboard = {
  get: (eventId: string) => request<LeaderboardResponse>(`/leaderboard/${eventId}`),
  getWithTreasures: (eventId: string) => request<LeaderboardResponse>(`/leaderboard/${eventId}?treasures=true`),
};

// Admin Teams
export const adminTeams = {
  list: () => request<Team[]>('/admin/teams'),
  get: (teamId: string) => request<Team>(`/admin/teams/${teamId}`),
  update: (teamId: string, data: Partial<Team>) => request<Team>(`/admin/teams/${teamId}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (teamId: string) => request<void>(`/admin/teams/${teamId}`, { method: 'DELETE' }),
};

// Types
export interface Event {
  eventId: string;
  name: string;
  description: string;
  date: string;
  status: 'active' | 'closed';
  createdAt: string;
}

export interface Team {
  teamId: string;
  company: string;
  department: string;
  name: string;
  description: string;
  username: string;
  eventId?: string;
  monthlySpendings?: number;
}

export interface Treasure {
  treasureId: string;
  eventId: string;
  teamId: string;
  name: string;
  description: string;
  metal: 'bronze' | 'silver' | 'gold';
  monthlySavings: number;
  savingsPercentage: number;
  immediateImplementation: boolean;
  ongoingGovernance: boolean;
  consoleLink?: string;
  cfmTipsLink?: string;
  points: number;
  createdAt: string;
}

export interface LeaderboardEntry {
  teamId: string;
  teamName: string;
  company: string;
  totalPoints: number;
  treasureCount: number;
}
