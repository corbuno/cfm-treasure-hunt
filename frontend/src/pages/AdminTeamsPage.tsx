import { useState, useEffect } from 'react';
import { adminTeams } from '../api';
import type { Team } from '../api';

export function AdminTeamsPage() {
  const [teamsList, setTeamsList] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ name: '', company: '', department: '', description: '', monthlySpendings: 0 });

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      const data = await adminTeams.list();
      setTeamsList(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (team: Team) => {
    setForm({
      name: team.name,
      company: team.company,
      department: team.department || '',
      description: team.description || '',
      monthlySpendings: team.monthlySpendings || 0,
    });
    setEditingId(team.teamId);
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({ name: '', company: '', department: '', description: '', monthlySpendings: 0 });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setError('');
    setSuccess('');

    try {
      const updated = await adminTeams.update(editingId, form);
      setTeamsList(teamsList.map(t => t.teamId === editingId ? updated : t));
      setEditingId(null);
      setSuccess('Team updated successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDelete = async (teamId: string, teamName: string) => {
    if (!confirm(`Delete team "${teamName}" and ALL its treasures? This cannot be undone.`)) return;
    setError('');
    setSuccess('');

    try {
      await adminTeams.delete(teamId);
      setTeamsList(teamsList.filter(t => t.teamId !== teamId));
      setSuccess(`Team "${teamName}" deleted`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  if (loading) return <div className="loading">Loading teams...</div>;

  return (
    <div className="page">
      <h1>👥 Manage Teams</h1>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {editingId && (
        <div className="card form-card" style={{ maxWidth: '560px', marginBottom: '1.5rem' }}>
          <h2>Edit Team</h2>
          <form onSubmit={handleUpdate}>
            <div className="form-group">
              <label htmlFor="team-name">Team Name *</label>
              <input id="team-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="team-company">Company *</label>
              <input id="team-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="team-department">Department</label>
              <input id="team-department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="team-description">Description</label>
              <textarea id="team-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label htmlFor="team-spendings">Monthly AWS Spendings ($)</label>
              <input id="team-spendings" type="number" min="0" value={form.monthlySpendings} onChange={(e) => setForm({ ...form, monthlySpendings: Number(e.target.value) })} />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Save</button>
              <button type="button" className="btn btn-secondary" onClick={handleCancelEdit}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="teams-list">
        {teamsList.map((team) => (
          <div key={team.teamId} className="card" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3>{team.name}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: '0.25rem 0' }}>
                  {team.company}{team.department ? ` · ${team.department}` : ''}
                </p>
                {team.description && <p style={{ fontSize: '0.85rem', margin: '0.25rem 0' }}>{team.description}</p>}
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  @{team.username}{team.monthlySpendings ? ` · $${team.monthlySpendings.toLocaleString()}/mo` : ''} {team.eventId ? `· Event: ${team.eventId.substring(0, 8)}...` : '· No event'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-small" onClick={() => handleEdit(team)}>Edit</button>
                <button className="btn btn-small btn-danger" onClick={() => handleDelete(team.teamId, team.name)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {teamsList.length === 0 && (
        <div className="empty-state">
          <p>No teams registered yet.</p>
        </div>
      )}
    </div>
  );
}
