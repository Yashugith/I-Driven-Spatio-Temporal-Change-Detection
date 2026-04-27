// src/pages/Register.jsx
import React, { useState } from 'react';
import { registerUser } from '../utils/auth';

export default function Register({ onNavigate = () => {} }) {
  const [name, setName]     = useState('');
  const [email, setEmail]   = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [msg, setMsg] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      await registerUser({ name: name.trim(), email: email.trim(), password });
      setMsg({ type: 'success', text: 'Registration successful — please Sign in.' });
      // clear fields
      setName(''); setEmail(''); setPassword('');
      // after short delay go to sign-in
      setTimeout(() => onNavigate('login'), 1200);
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">Create an account</h2>

        {msg && (
          <div className={`auth-msg ${msg.type === 'error' ? 'error' : 'success'}`}>
            {msg.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            <div className="field-label">Full name</div>
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" required />
          </label>

          <label>
            <div className="field-label">Email</div>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required />
          </label>

          <label>
            <div className="field-label">Password</div>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Choose a password" required />
          </label>

          <div className="auth-actions">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Registering…' : 'Register'}
            </button>
            <button type="button" className="btn-secondary" onClick={()=>onNavigate('welcome')}>
              Cancel
            </button>
          </div>
        </form>

        <div className="auth-foot">
          Already registered? <button className="link-btn" onClick={()=>onNavigate('login')}>Sign in</button>
        </div>
      </div>
    </div>
  );
}
