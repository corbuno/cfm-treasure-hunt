import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { events as eventsApi, teams as teamsApi, isLoggedIn, getRole } from '../api';
import type { Event } from '../api';

export function EventsPage() {
  const [eventsList, setEventsList] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [currentEventId, setCurrentEventId] = useState<string | null>(null);

  const loggedIn = isLoggedIn();
  const role = getRole();

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      const data = await eventsApi.list();
      setEventsList(data);
      if (loggedIn && role === 'team') {
        const team = await teamsApi.me();
        setCurrentEventId(team.eventId || null);
      }
    } catch (err) {
      console.error('Failed to load events', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (eventId: string) => {
    setJoining(eventId);
    setMessage('');
    try {
      await teamsApi.joinEvent(eventId);
      setCurrentEventId(eventId);
      setMessage('Successfully joined the event!');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to join');
    } finally {
      setJoining(null);
    }
  };

  if (loading) return <div className="loading">Loading events...</div>;

  return (
    <div className="page">
      <h1>🗺️ Events</h1>
      <p className="subtitle">Select an event to view its leaderboard or join the treasure hunt.</p>

      {message && <div className="success-message">{message}</div>}

      <div className="events-grid">
        {eventsList.map((event) => (
          <div key={event.eventId} className="card event-card">
            <div className="event-tags">
              <span className="event-status" data-status={event.status}>{event.status}</span>
              {loggedIn && role === 'team' && currentEventId === event.eventId && (
                <span className="event-status" data-status="joined">joined</span>
              )}
            </div>
            <h2>{event.name}</h2>
            {event.date && <p className="event-date">📅 {event.date}</p>}
            <p>{event.description}</p>
            <div className="event-actions">
              <Link to={`/leaderboard/${event.eventId}`} className="btn btn-secondary">
                🏆 Leaderboard
              </Link>
              {loggedIn && role === 'team' && event.status === 'active' && currentEventId !== event.eventId && (
                <button
                  className="btn btn-secondary"
                  onClick={() => handleJoin(event.eventId)}
                  disabled={joining === event.eventId}
                >
                  {joining === event.eventId ? 'Joining...' : '⚓ Join Event'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {eventsList.length === 0 && (
        <div className="empty-state">
          <p>No events available yet. Check back soon!</p>
        </div>
      )}
    </div>
  );
}
