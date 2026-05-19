import { useState, useEffect } from 'react';
import { events as eventsApi } from '../api';
import type { Event } from '../api';

export function AdminEventsPage() {
  const [eventsList, setEventsList] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', description: '', date: '', status: 'active' as 'active' | 'closed' });

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      const data = await eventsApi.list();
      setEventsList(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({ name: '', description: '', date: '', status: 'active' });
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const handleEdit = (event: Event) => {
    setForm({ name: event.name, description: event.description, date: event.date || '', status: event.status });
    setEditingId(event.eventId);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event?')) return;
    try {
      await eventsApi.delete(eventId);
      setEventsList(eventsList.filter(e => e.eventId !== eventId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingId) {
        const updated = await eventsApi.update(editingId, form);
        setEventsList(eventsList.map(ev => ev.eventId === editingId ? updated : ev));
      } else {
        const created = await eventsApi.create(form);
        setEventsList([...eventsList, created]);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    }
  };

  if (loading) return <div className="loading">Loading events...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>🔧 Manage Events</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Event</button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <div className="card form-card">
          <h2>{editingId ? 'Edit Event' : 'New Event'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="event-name">Name *</label>
              <input
                id="event-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="event-description">Description</label>
              <textarea
                id="event-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="event-date">Date</label>
              <input
                id="event-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            {editingId && (
              <div className="form-group">
                <label htmlFor="event-status">Status</label>
                <select
                  id="event-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'closed' })}
                >
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            )}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">{editingId ? 'Update' : 'Create'}</button>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="events-list">
        {eventsList.map((event) => (
          <div key={event.eventId} className="card event-card">
            <div className="event-status" data-status={event.status}>{event.status}</div>
            <h3>{event.name}</h3>
            {event.date && <p className="event-date">📅 {event.date}</p>}
            <p>{event.description}</p>
            <div className="event-actions">
              <button className="btn btn-small" onClick={() => handleEdit(event)}>Edit</button>
              <button className="btn btn-small btn-danger" onClick={() => handleDelete(event.eventId)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      {eventsList.length === 0 && !showForm && (
        <div className="empty-state">
          <p>No events yet. Create your first event to get started!</p>
        </div>
      )}
    </div>
  );
}
