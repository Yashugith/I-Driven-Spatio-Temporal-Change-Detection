// src/pages/Logout.jsx
import React, { useEffect, useState } from 'react';
import { signOut } from '../utils/auth';

export default function Logout({ onNavigate = () => {} }) {
  const [status, setStatus] = useState('Signing out...');

  useEffect(() => {
    let cancelled = false;

    async function doSignOut() {
      try {
        setStatus('Signing out — clearing session...');
        // signOut clears local storage and optionally notifies backend
        await signOut();

        if (!cancelled) {
          setStatus('Signed out. Redirecting to welcome...');
          // small delay so user sees the message
          setTimeout(() => onNavigate && onNavigate('welcome'), 700);
        }
      } catch (err) {
        console.error('Logout error:', err);
        if (!cancelled) {
          setStatus('Sign-out error. Try again.');
          // fallback redirect after a short delay
          setTimeout(() => onNavigate && onNavigate('welcome'), 1000);
        }
      }
    }

    doSignOut();
    return () => { cancelled = true; };
  }, [onNavigate]);

  return (
    <div style={{
      minHeight: '70vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24
    }}>
      <div style={{
        background: '#071022',
        color: '#dff6ff',
        padding: 28,
        borderRadius: 10,
        boxShadow: '0 6px 20px rgba(0,0,0,0.5)',
        width: 640,
        maxWidth: '94%'
      }}>
        <h2 style={{ margin: 0, color: '#20b3ff' }}>Signing out</h2>
        <p style={{ marginTop: 12, color: '#cfeffc' }}>{status}</p>
        <div style={{ marginTop: 18 }}>
          <small style={{ color: '#9fb8c5' }}>
            You will be redirected to the welcome screen. If this does not happen, click
            <button
              style={{
                marginLeft: 8,
                background:'#2b8cff',
                border:'none',
                color:'#fff',
                padding:'6px 10px',
                borderRadius:6,
                cursor:'pointer'
              }}
              onClick={() => onNavigate && onNavigate('welcome')}
            >
              Go to Welcome
            </button>
          </small>
        </div>
      </div>
    </div>
  );
}
