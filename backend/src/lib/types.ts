export interface Event {
  eventId: string;
  name: string;
  description: string;
  createdAt: string;
  status: 'active' | 'closed';
}

export type Metal = 'bronze' | 'silver' | 'gold';

export interface Treasure {
  treasureId: string;
  eventId: string;
  teamId: string;
  name: string;
  description: string;
  metal: Metal;
  monthlySavings: number;
  savingsPercentage: number;
  immediateImplementation: boolean;
  ongoingGovernance: boolean;
  points: number;
  createdAt: string;
}

export interface Team {
  teamId: string;
  company: string;
  department: string;
  name: string;
  description: string;
  username: string;
  passwordHash: string;
  eventId?: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  teamId: string;
  teamName: string;
  company: string;
  totalPoints: number;
  treasureCount: number;
}
