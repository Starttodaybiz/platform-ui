// The help form as an app mounts it, with the network answered by window.__answer (set by the test).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { LoginHelpForm, rememberForHelp } from '../src/login-help/index.js';

window.__posts = [];
window.fetch = async (url, init) => {
  window.__posts.push({ url: String(url), body: JSON.parse(init.body) });
  const [status, body] = window.__answer || [200, { ok: true }];
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
};
window.rememberForHelp = rememberForHelp;

// Which props the form gets is set by the test before load (window.__props), the way an app writes them in its own
// source, rather than read from the page's address.
createRoot(document.getElementById('root')).render(
  <div style={{ maxWidth: 420, margin: '40px auto', padding: 28, background: '#fff', borderRadius: 8 }}>
    <LoginHelpForm {...(window.__props || {})} />
  </div>,
);
