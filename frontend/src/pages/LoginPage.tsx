import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { teams, setTeamToken, setAdminToken, logout } from '../api';
import { PasswordInput } from '../components/PasswordInput';

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (isAdmin) {
        const result = await teams.adminLogin(password);
        setAdminToken(result.token.split(':')[1]); // extract password from token
        navigate('/admin/events');
      } else {
        const result = await teams.login({ username, password });
        setTeamToken(result.token, result.teamId, result.name);
        navigate('/dashboard');
      }
    } catch (err) {
      logout();
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  return (
    <div className="page-center">
      <div className="form-wrapper">
        <h1>Login</h1>
        <div className="card form-card">
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-type">Login as</label>
            <select
              id="login-type"
              value={isAdmin ? 'admin' : 'team'}
              onChange={(e) => setIsAdmin(e.target.value === 'admin')}
            >
              <option value="team">Team</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {!isAdmin && (
            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">Login</button>
        </form>
        <p className="form-footer">
          Don't have a team? <Link to="/register">Register here</Link>
        </p>
        </div>
      </div>
    </div>
  );
}
