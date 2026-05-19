import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { teams as teamsApi, treasures as treasuresApi, events as eventsApi } from '../api';
import type { Team, Treasure } from '../api';

export function DashboardPage() {
  const [team, setTeam] = useState<Team | null>(null);
  const [teamTreasures, setTeamTreasures] = useState<Treasure[]>([]);
  const [eventName, setEventName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [teamData, treasureData] = await Promise.all([
        teamsApi.me(),
        treasuresApi.list(),
      ]);
      setTeam(teamData);
      setTeamTreasures(treasureData);
      if (teamData.eventId) {
        const event = await eventsApi.get(teamData.eventId);
        setEventName(event.name);
      }
    } catch (err) {
      console.error('Failed to load dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (!team) return <div className="error-message">Failed to load team data</div>;

  const totalPoints = teamTreasures.reduce((sum, t) => sum + t.points, 0);
  const bronzeCount = teamTreasures.filter(t => t.metal === 'bronze').length;
  const silverCount = teamTreasures.filter(t => t.metal === 'silver').length;
  const goldCount = teamTreasures.filter(t => t.metal === 'gold').length;

  return (
    <div className="page">
      <h1>⚓ Team Dashboard</h1>
      <div className="team-info card">
        <h2>{team.name}</h2>
        <p><strong>Company:</strong> {team.company}</p>
        {team.department && <p><strong>Department:</strong> {team.department}</p>}
        {team.description && <p><strong>Description:</strong> {team.description}</p>}
        {team.eventId && (
          <p><strong>Current Event:</strong> {eventName || '...'} <Link to={`/leaderboard/${team.eventId}`} className="btn btn-small btn-secondary">🏆 Leaderboard</Link></p>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{totalPoints}</div>
          <div className="stat-label">Total Points</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{teamTreasures.length}</div>
          <div className="stat-label">Treasures Found</div>
        </div>
        <div className="stat-card gold">
          <div className="stat-value">🥇 {goldCount}</div>
          <div className="stat-label">Gold</div>
        </div>
        <div className="stat-card silver">
          <div className="stat-value">🥈 {silverCount}</div>
          <div className="stat-label">Silver</div>
        </div>
        <div className="stat-card bronze">
          <div className="stat-value">🥉 {bronzeCount}</div>
          <div className="stat-label">Bronze</div>
        </div>
      </div>

    </div>
  );
}
