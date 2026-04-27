// src/pages/Login.jsx
import React, { useState, useEffect } from 'react';
import { signIn, setCurrentUser } from '../utils/auth'; // setCurrentUser saves user to localStorage

export default function Login({ onNavigate = () => {}, onSignIn = () => {} }) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [msg, setMsg]           = useState(null);

  // Lock scroll while modal is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);

    try {
      console.log('Login: sending credentials for', email);
      const res = await signIn({ email: email.trim(), password });

      // signIn() should throw on error or return an object with user
      const user = res && (res.user || res);

      if (!user) {
        throw new Error('Login response did not include user object.');
      }

      // persist user locally for currentUser() helper
      try {
        setCurrentUser(user);
      } catch (err) {
        console.warn('setCurrentUser failed:', err);
      }

      // notify parent and navigate to dashboard
      try {
        if (typeof onSignIn === 'function') {
          console.log('Login: calling onSignIn');
          onSignIn(user);
        }
      } catch (err) {
        console.warn('onSignIn handler threw:', err);
      }

      // Immediately navigate to dashboard
      try {
        console.log('Login: navigating to dashboard');
        if (typeof onNavigate === 'function') onNavigate('dashboard');
      } catch (err) {
        console.warn('onNavigate handler threw:', err);
      }

      setMsg({ type: 'success', text: 'Signed in successfully.' });
    } catch (err) {
      console.error('Login error:', err);
      setMsg({ type: 'error', text: err.message || 'Sign-in failed.' });
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    onNavigate('welcome');
  }

  // Close on Escape
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') handleClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Sign in dialog">
      <div className="modal-card slide-down">
        <button className="modal-close" onClick={handleClose} aria-label="Close sign in">✕</button>

        <div className="modal-content">
          <h2 className="auth-title" style={{ textAlign: 'center', color: 'var(--cyan-2)' }}>Sign In</h2>

          {msg && (
            <div className={`auth-msg ${msg.type === 'error' ? 'error' : 'success'}`}>
              {msg.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              <div className="field-label">Email:</div>
              <input
                autoFocus
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                type="email"
                required
              />
            </label>

            <label>
              <div className="field-label">Password:</div>
              <input
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Your password"
                type="password"
                required
              />
            </label>

            <div className="auth-actions" style={{ marginTop: 18 }}>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign In'}
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => onNavigate('register')}
              >
                Register
              </button>
            </div>
          </form>

          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <small style={{ color: 'var(--muted)' }}>
              New user? <button className="link-btn" onClick={() => onNavigate('register')}>Register here</button>
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}
