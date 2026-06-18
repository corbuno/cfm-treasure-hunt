import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { leaderboard as leaderboardApi, events as eventsApi, getRole } from '../api';
import type { LeaderboardEntry, Treasure, Event } from '../api';

export function LeaderboardPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [totalEstimatedSavings, setTotalEstimatedSavings] = useState<number | undefined>();
  const [allTreasures, setAllTreasures] = useState<(Treasure & { teamName: string; estimatedSavings?: number })[]>([]);
  const [showTreasures, setShowTreasures] = useState(false);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const isAdmin = getRole() === 'admin';

  useEffect(() => {
    if (eventId) loadData(eventId);
  }, [eventId]);

  const loadData = async (id: string) => {
    try {
      const [leaderboardData, eventData] = await Promise.all([
        isAdmin ? leaderboardApi.getWithTreasures(id) : leaderboardApi.get(id),
        eventsApi.get(id),
      ]);
      setEntries(leaderboardData.entries);
      setTotalEstimatedSavings(leaderboardData.totalEstimatedSavings);
      if (leaderboardData.treasures) {
        setAllTreasures(leaderboardData.treasures);
      }
      setEvent(eventData);
    } catch (err) {
      console.error('Failed to load leaderboard', err);
    } finally {
      setLoading(false);
    }
  };

  const exportCsv = () => {
    const headers = ['Team', 'Name', 'Description', 'Category', 'Savings %', 'Estimated Savings ($/mo)', 'Immediate Implementation', 'Ongoing Governance', 'Console Link', 'CFM TIPs Link', 'Points', 'Created At'];
    const rows = allTreasures.map(t => [
      `"${t.teamName.replace(/"/g, '""')}"`,
      `"${t.name.replace(/"/g, '""').replace(/[\r\n]+/g, ' ')}"`,
      `"${t.description.replace(/"/g, '""').replace(/[\r\n]+/g, ' ')}"`,
      t.metal,
      t.savingsPercentage > 10 ? '>10%' : t.savingsPercentage >= 5 ? '5-10%' : t.savingsPercentage >= 1 ? '1-5%' : 'N/A',
      t.estimatedSavings ? `$${t.estimatedSavings}` : '',
      t.immediateImplementation ? 'Yes' : 'No',
      t.ongoingGovernance ? 'Yes' : 'No',
      t.consoleLink ? `"${t.consoleLink}"` : '',
      t.cfmTipsLink ? `"${t.cfmTipsLink}"` : '',
      t.points,
      t.createdAt,
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event?.name || 'event'}-treasures.csv`;
    a.click();
    URL.revokeObjectURL(url);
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

  const metalEmoji = (metal: string) => {
    switch (metal) {
      case 'gold': return '🥇';
      case 'silver': return '🥈';
      case 'bronze': return '🥉';
      default: return '';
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
            <span className="treasures">Treasures</span>
            <span className="points">Points</span>
          </div>
          {entries.map((entry, index) => (
            <div key={entry.teamId} className={`leaderboard-row ${index < 3 ? 'top-three' : ''}`}>
              <span className="rank">{getRankEmoji(index)}</span>
              <span className="team-name">{entry.teamName}</span>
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

      {isAdmin && allTreasures.length > 0 && (
        <div style={{ marginTop: '2rem' }}>
          <div className="page-header">
            <button className="btn btn-secondary" onClick={() => setShowTreasures(!showTreasures)}>
              {showTreasures ? 'Hide' : 'Show'} All Treasures ({allTreasures.length})
            </button>
            <button className="btn btn-primary" onClick={exportCsv}>
              📥 Export CSV
            </button>
          </div>

          {showTreasures && (
            <div className="treasures-list" style={{ marginTop: '1rem' }}>
              {allTreasures.map(treasure => (
                <div key={treasure.treasureId} className={`card treasure-card metal-${treasure.metal}`}>
                  <div className="treasure-header">
                    <span className="treasure-metal">{metalEmoji(treasure.metal)}</span>
                    <h3>{treasure.name}</h3>
                    <div className="treasure-header-right">
                      <span className="treasure-points">{treasure.points} pts</span>
                      <span className="treasure-event">{treasure.teamName}</span>
                    </div>
                  </div>
                  {treasure.description && <p className="treasure-description">{treasure.description}</p>}
                  <div className="treasure-details">
                    <span>📊 {treasure.savingsPercentage > 10 ? '>10%' : treasure.savingsPercentage >= 5 ? '5-10%' : treasure.savingsPercentage >= 1 ? '1-5%' : 'N/A'} of spendings</span>
                    {treasure.estimatedSavings && <span>💰 ~${treasure.estimatedSavings.toLocaleString()}/mo</span>}
                    {treasure.immediateImplementation && <span>⚡ Quick win</span>}
                    {treasure.ongoingGovernance && <span>🛡️ Governance</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
