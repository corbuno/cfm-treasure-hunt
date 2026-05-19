import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { leaderboard as leaderboardApi, events as eventsApi } from '../api';
import type { LeaderboardEntry, Event } from '../api';

export function LeaderboardPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [totalEstimatedSavings, setTotalEstimatedSavings] = useState<number | undefined>();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (eventId) loadData(eventId);
  }, [eventId]);

  const loadData = async (id: string) => {
    try {
      const [leaderboardData, eventData] = await Promise.all([
        leaderboardApi.get(id),
        eventsApi.get(id),
      ]);
      setEntries(leaderboardData.entries);
      setTotalEstimatedSavings(leaderboardData.totalEstimatedSavings);
      setEvent(eventData);
    } catch (err) {
      console.error('Failed to load leaderboard', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading leaderboard...</div>;

  const getRankEmoji = (index: number) => {
    switch (index) {
      case 0: return '🥇';
      case 1: return '🥈';
      case 2: return '🥉';
      default: return `#${index + 1}`;
    }
  };

  return (
    <div className="page">
      <h1>🏆 Leaderboard</h1>
      {event && <h2 className="event-title">{event.name}</h2>}

      {totalEstimatedSavings && (
        <div className="estimated-savings">
          💰 Total estimated minimum savings: <strong>${totalEstimatedSavings.toLocaleString()}/mo</strong>
        </div>
      )}

      {entries.length > 0 ? (
        <div className="leaderboard">
          <div className="leaderboard-header">
            <span className="rank">Rank</span>
            <span className="team-name">Team</span>
            <span className="company">Company</span>
            <span className="treasures">Treasures</span>
            <span className="points">Points</span>
          </div>
          {entries.map((entry, index) => (
            <div key={entry.teamId} className={`leaderboard-row ${index < 3 ? 'top-three' : ''}`}>
              <span className="rank">{getRankEmoji(index)}</span>
              <span className="team-name">{entry.teamName}</span>
              <span className="company">{entry.company}</span>
              <span className="treasures">{entry.treasureCount}</span>
              <span className="points">{entry.totalPoints}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>No team has submitted treasures for this event yet. Be the first!</p>
        </div>
      )}
    </div>
  );
}
