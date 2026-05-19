import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { teams, setTeamToken } from '../api';
import { PasswordInput } from '../components/PasswordInput';

export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    password: '',
    name: '',
    company: '',
    department: '',
    description: '',
    monthlySpendings: 0,
  });
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const result = await teams.register(form);
      setTeamToken(result.token, result.teamId, result.name);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    }
  };

  return (
    <div className="page-center">
      <div className="form-wrapper">
        <h1>Register Team</h1>
        <div className="card form-card">
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Team Name *</label>
            <input id="name" name="name" value={form.name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label htmlFor="company">Company *</label>
            <input id="company" name="company" value={form.company} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label htmlFor="department">Department</label>
            <input id="department" name="department" value={form.department} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea id="description" name="description" value={form.description} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="monthlySpendings">Monthly AWS Spendings ($, without credits)</label>
            <input id="monthlySpendings" name="monthlySpendings" type="number" min="0" value={form.monthlySpendings} onChange={(e) => setForm({ ...form, monthlySpendings: Number(e.target.value) })} />
          </div>
          <div className="form-group">
            <label htmlFor="username">Username *</label>
            <input id="username" name="username" value={form.username} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password *</label>
            <PasswordInput
              id="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">Register</button>
        </form>
        <p className="form-footer">
          Already have a team? <Link to="/login">Login here</Link>
        </p>
        </div>
      </div>
    </div>
  );
}
