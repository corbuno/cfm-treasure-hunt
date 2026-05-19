import { useState, useEffect } from 'react';
import { teams as teamsApi } from '../api';
import type { Team } from '../api';

export function ProfilePage() {
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    name: '',
    company: '',
    department: '',
    description: '',
    monthlySpendings: 0,
  });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await teamsApi.me();
      setTeam(data);
      setForm({
        name: data.name,
        company: data.company,
        department: data.department || '',
        description: data.description || '',
        monthlySpendings: data.monthlySpendings || 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const updated = await teamsApi.updateProfile(form);
      setTeam(updated);
      setEditing(false);
      setSuccess('Profile updated successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  if (loading) return <div className="loading">Loading profile...</div>;
  if (!team) return <div className="error-message">Failed to load profile</div>;

  return (
    <div className="page">
      <h1>👤 Team Profile</h1>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {!editing ? (
        <div className="card">
          <h2>{team.name}</h2>
          <p><strong>Company:</strong> {team.company}</p>
          {team.department && <p><strong>Department:</strong> {team.department}</p>}
          {team.description && <p><strong>Description:</strong> {team.description}</p>}
          {team.monthlySpendings !== undefined && team.monthlySpendings > 0 && <p><strong>Monthly AWS Spendings:</strong> ${team.monthlySpendings.toLocaleString()}</p>}
          <p><strong>Username:</strong> {team.username}</p>
          <div className="form-actions" style={{ marginTop: '1.5rem' }}>
            <button className="btn btn-secondary" onClick={() => setEditing(true)}>Edit</button>
          </div>
        </div>
      ) : (
        <div className="card form-card" style={{ maxWidth: '560px' }}>
          <h2>Edit Profile</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="profile-name">Team Name *</label>
              <input
                id="profile-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="profile-company">Company *</label>
              <input
                id="profile-company"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="profile-department">Department</label>
              <input
                id="profile-department"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="profile-description">Description</label>
              <textarea
                id="profile-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="profile-spendings">Monthly AWS Spendings ($, without credits)</label>
              <input
                id="profile-spendings"
                type="number"
                min="0"
                value={form.monthlySpendings}
                onChange={(e) => setForm({ ...form, monthlySpendings: Number(e.target.value) })}
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Save</button>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
