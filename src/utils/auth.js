// src/utils/auth.js
// Minimal, self-contained auth helpers used throughout the app.
// - stores user in localStorage under USER_KEY
// - provides signIn, registerUser, signOut, currentUser, setCurrentUser

const USER_KEY = 'my_spatio_app_user';

/**
 * currentUser() -> object|null
 */
export function currentUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.warn('currentUser parse error', e);
    return null;
  }
}

/**
 * setCurrentUser(user) -> void
 */
export function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem(USER_KEY);
  } else {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

/**
 * signIn({ email, password }) -> Promise<{ user }>
 * Replace with real backend call if available.
 */
export async function signIn({ email, password }) {
  // TODO: swap this stub with your backend auth call
  // e.g. POST /api/auth/login -> returns { user, token }
  const fakeUser = {
    email,
    name: email.split('@')[0] || 'user',
    token: 'dev-' + Math.random().toString(36).slice(2),
  };
  setCurrentUser(fakeUser);
  return { user: fakeUser };
}

/**
 * registerUser({ name, email, password }) -> Promise<{ user }>
 * If you have a backend register endpoint, call it here.
 * This stub simply creates a local user and stores it.
 */
export async function registerUser({ name, email, password }) {
  // TODO: replace with actual backend registration call if available
  const newUser = {
    email,
    name: name || email.split('@')[0] || 'user',
    token: 'dev-' + Math.random().toString(36).slice(2),
  };
  setCurrentUser(newUser);
  return { user: newUser };
}

/**
 * signOut() -> Promise<void>
 * Clears local auth state. Optionally notify backend logout endpoint.
 */
export async function signOut() {
  try {
    // If you have a backend logout endpoint, call it here (silent).
    // e.g. await fetch(`${process.env.REACT_APP_BACKEND}/api/logout`, { method: 'POST', credentials:'include' });

    localStorage.removeItem(USER_KEY);
  } catch (err) {
    console.warn('signOut error (ignored):', err);
    try { localStorage.removeItem(USER_KEY); } catch (_) {}
  }
}

/**
 * default export convenience
 */
export default {
  currentUser,
  setCurrentUser,
  signIn,
  registerUser,
  signOut,
};
