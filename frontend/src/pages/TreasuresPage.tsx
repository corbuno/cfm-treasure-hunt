import { useState, useEffect } from 'react';
import { treasures as treasuresApi, teams as teamsApi, events as eventsApi } from '../api';
import type { Treasure, Team } from '../api';

export function TreasuresPage() {
  const [treasuresList, setTreasuresList] = useState<Treasure[]>([]);
  const [team, setTeam] = useState<Team | null>(null);
  const [eventNames, setEventNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    metal: 'bronze' as 'bronze' | 'silver' | 'gold',
    monthlySavings: 0,
    savingsPercentage: 0,
    immediateImplementation: false,
    ongoingGovernance: false,
    consoleLink: '',
    cfmTipsLink: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [treasureData, teamData] = await Promise.all([
        treasuresApi.list(),
        teamsApi.me(),
      ]);
      setTreasuresList(treasureData);
      setTeam(teamData);

      // Fetch event names for all unique eventIds
      const eventIds = [...new Set(treasureData.map(t => t.eventId))];
      const names: Record<string, string> = {};
      await Promise.all(eventIds.map(async (id) => {
        try {
          const event = await eventsApi.get(id);
          names[id] = event.name;
        } catch { /* ignore */ }
      }));
      setEventNames(names);
    } catch (err) {
      console.error('Failed to load treasures', err);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      metal: 'bronze',
      monthlySavings: 0,
      savingsPercentage: 0,
      immediateImplementation: false,
      ongoingGovernance: false,
      consoleLink: '',
      cfmTipsLink: '',
    });
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const handleEdit = (treasure: Treasure) => {
    setForm({
      name: treasure.name,
      description: treasure.description,
      metal: treasure.metal,
      monthlySavings: treasure.monthlySavings,
      savingsPercentage: treasure.savingsPercentage,
      immediateImplementation: treasure.immediateImplementation,
      ongoingGovernance: treasure.ongoingGovernance,
      consoleLink: treasure.consoleLink || '',
      cfmTipsLink: treasure.cfmTipsLink || '',
    });
    setEditingId(treasure.treasureId);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (treasureId: string) => {
    if (!confirm('Are you sure you want to delete this treasure?')) return;
    try {
      await treasuresApi.delete(treasureId);
      setTreasuresList(treasuresList.filter(t => t.treasureId !== treasureId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!team?.eventId) {
      setError('You must join an event first before adding treasures.');
      return;
    }

    try {
      if (editingId) {
        const updated = await treasuresApi.update(editingId, form);
        setTreasuresList(treasuresList.map(t => t.treasureId === editingId ? updated : t));
      } else {
        const created = await treasuresApi.create({ ...form, eventId: team.eventId });
        setTreasuresList([...treasuresList, created]);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    }
  };

  const metalEmoji = (metal: string) => {
    switch (metal) {
      case 'bronze': return '🥉';
      case 'silver': return '🥈';
      case 'gold': return '🥇';
      default: return '';
    }
  };

  const exportCsv = () => {
    const headers = ['Name', 'Description', 'Category', 'Savings % of Spendings', 'Immediate Implementation', 'Ongoing Governance', 'Console Link', 'CFM TIPs Link', 'Points', 'Created At'];
    const rows = treasuresList.map(t => [
      `"${t.name.replace(/"/g, '""').replace(/[\r\n]+/g, ' ')}"`,
      `"${t.description.replace(/"/g, '""').replace(/[\r\n]+/g, ' ')}"`,
      t.metal,
      t.savingsPercentage > 10 ? '>10%' : t.savingsPercentage >= 5 ? '5-10%' : t.savingsPercentage >= 1 ? '1-5%' : 'N/A',
      t.immediateImplementation ? 'Yes' : 'No',
      t.ongoingGovernance ? 'Yes' : 'No',
      t.consoleLink ? `"${t.consoleLink}"` : '',
      t.cfmTipsLink ? `"${t.cfmTipsLink}"` : '',
      t.points,
      t.createdAt,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `treasures-${team?.name || 'export'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="loading">Loading treasures...</div>;

  const totalPoints = treasuresList.reduce((sum, t) => sum + t.points, 0);

  // Calculate estimated minimum savings based on savings percentage tiers
  const estimatedSavings = team?.monthlySpendings ? treasuresList.reduce((sum, t) => {
    if (t.savingsPercentage > 10) return sum + team.monthlySpendings! * 0.10;
    if (t.savingsPercentage >= 5) return sum + team.monthlySpendings! * 0.05;
    if (t.savingsPercentage >= 1) return sum + team.monthlySpendings! * 0.01;
    return sum;
  }, 0) : null;

  return (
    <div className="page">
      <div className="page-header">
        <h1>💎 My Treasures — {totalPoints} pts</h1>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={exportCsv} disabled={treasuresList.length === 0}>📥 Export CSV</button>
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Treasure</button>
        </div>
      </div>

      {estimatedSavings !== null && estimatedSavings > 0 && (
        <div className="estimated-savings">
          💰 Estimated minimum savings: <strong>${estimatedSavings.toLocaleString()}/mo</strong>
        </div>
      )}      {error && <div className="error-message">{error}</div>}

      {!team?.eventId && (
        <div className="warning-message">
          ⚠️ You need to join an event before you can add treasures. Go to <a href="/events">Events</a> to join one.
        </div>
      )}

      {showForm && (
        <div className="card form-card treasure-form">
          <h2>{editingId ? 'Edit Treasure' : 'New Treasure'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="treasure-name">Name *</label>
              <input
                id="treasure-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Idle EC2 instances in us-east-1"
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="treasure-description">Description</label>
              <textarea
                id="treasure-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the finding and recommended action..."
              />
            </div>
            <div className="form-group">
              <label htmlFor="treasure-metal">Category</label>
              <select
                id="treasure-metal"
                value={form.metal}
                onChange={(e) => setForm({ ...form, metal: e.target.value as 'bronze' | 'silver' | 'gold' })}
              >
                <option value="bronze">🥉 Bronze — Commitments & Foundational Wins</option>
                <option value="silver">🥈 Silver — Sizing & Waste Elimination</option>
                <option value="gold">🥇 Gold — Architecture & Service Optimization</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="treasure-savings">Estimated Savings{team?.monthlySpendings ? ` (compared to $${team.monthlySpendings.toLocaleString()} of monthly spendings)` : ''}</label>
              <select
                id="treasure-savings"
                value={form.savingsPercentage}
                onChange={(e) => setForm({ ...form, savingsPercentage: Number(e.target.value) })}
              >
                <option value={0}>Select savings range...</option>
                <option value={3}>💰 1-5% of spendings{team?.monthlySpendings ? ` (below $${Math.round(team.monthlySpendings * 0.05).toLocaleString()}/mo)` : ''}</option>
                <option value={7}>💰💰 5-10% of spendings{team?.monthlySpendings ? ` (below $${Math.round(team.monthlySpendings * 0.10).toLocaleString()}/mo)` : ''}</option>
                <option value={15}>💰💰💰 &gt;10% of spendings{team?.monthlySpendings ? ` (above $${Math.round(team.monthlySpendings * 0.10).toLocaleString()}/mo)` : ''}</option>
              </select>
            </div>
            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={form.immediateImplementation}
                  onChange={(e) => setForm({ ...form, immediateImplementation: e.target.checked })}
                />
                ⚡ Can be implemented immediately (quick win)
              </label>
            </div>
            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={form.ongoingGovernance}
                  onChange={(e) => setForm({ ...form, ongoingGovernance: e.target.checked })}
                />
                🛡️ Establishes ongoing governance (lasting impact)
              </label>
            </div>
            <div className="form-group">
              <label htmlFor="treasure-console-link">AWS Console Link</label>
              <input
                id="treasure-console-link"
                type="url"
                value={form.consoleLink}
                onChange={(e) => setForm({ ...form, consoleLink: e.target.value })}
                placeholder="https://us-east-1.console.aws.amazon.com/costmanagement/..."
              />
            </div>
            <div className="form-group">
              <label htmlFor="treasure-tips-link">CFM TIPs Link</label>
              <input
                id="treasure-tips-link"
                type="url"
                value={form.cfmTipsLink}
                onChange={(e) => setForm({ ...form, cfmTipsLink: e.target.value })}
                placeholder="https://catalog.workshops.aws/awscff/en-US/playbooks/..."
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingId ? 'Update' : 'Add Treasure'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="treasures-list">
        {treasuresList.map((treasure) => (
          <div key={treasure.treasureId} className={`card treasure-card metal-${treasure.metal}`}>
            <div className="treasure-header">
              <span className="treasure-metal">{metalEmoji(treasure.metal)}</span>
              <h3>{treasure.name}</h3>
              {treasure.consoleLink && <a href={treasure.consoleLink} target="_blank" rel="noopener noreferrer" className="btn btn-small">Console</a>}
              {treasure.cfmTipsLink && <a href={treasure.cfmTipsLink} target="_blank" rel="noopener noreferrer" className="btn btn-small">CFM TIPs</a>}
              <div className="treasure-header-right">
                <span className="treasure-points">{treasure.points} pts</span>
                <span className="treasure-event">{eventNames[treasure.eventId] || ''}</span>
              </div>
            </div>
            {treasure.description && <p className="treasure-description">{treasure.description}</p>}
            <div className="treasure-details">
              <span>📊 {treasure.savingsPercentage > 10 ? '>10%' : treasure.savingsPercentage >= 5 ? '5-10%' : treasure.savingsPercentage >= 1 ? '1-5%' : 'N/A'} of spendings</span>
              {treasure.immediateImplementation && <span>⚡ Quick win</span>}
              {treasure.ongoingGovernance && <span>🛡️ Governance</span>}
            </div>
            <div className="treasure-actions">
              <button className="btn btn-small" onClick={() => handleEdit(treasure)}>Edit</button>
              <button className="btn btn-small btn-danger" onClick={() => handleDelete(treasure.treasureId)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      {treasuresList.length === 0 && !showForm && (
        <div className="empty-state">
          <p>No treasures found yet. Start hunting for CFM improvements!</p>
        </div>
      )}
    </div>
  );
}
