export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export const date = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const dateTime = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const shortId = (id = '') => `#${String(id).slice(-6).toUpperCase()}`;

export const titleCase = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

export const SIZES = [6, 7, 8, 9, 10, 11];
export const CATEGORIES = ['running', 'casual', 'basketball'];
