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

const params = new URLSearchParams(location.search);
createRoot(document.getElementById('root')).render(
  <div style={{ maxWidth: 420, margin: '40px auto', padding: 28, background: '#fff', borderRadius: 8 }}>
    <LoginHelpForm resetHref={params.get('reset') || undefined} />
  </div>,
);
