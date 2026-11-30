'use client';
/**
 * The "Help signing in" form. An app renders it inside its own sign-in card at /login/help and mounts the handler
 * from ./server.js at the endpoint. See ./words.js for what it promises and what it never says.
 *
 *   import { LoginHelpForm } from '@start-today/platform-ui/login-help';
 *   <LoginHelpForm resetHref="/forgot-password" />
 *
 * resetHref: where the app's own "Forgot password" page is, if it has one. The form then offers it first, because a
 * reset the person does themselves is faster than a person replying.
 */
import React, { useEffect, useRef, useState } from 'react';
import { PROBLEMS, DETAIL_MAX, INTRO, CONFIRMATION, UNAVAILABLE, HANDOFF_KEY } from './words.js';

const NAVY = '#1E3A5F';
// The form is drawn for a WHITE card. Many apps' layouts declare <meta name="color-scheme" content="dark"> (or "light
// dark") for the dark app behind sign-in, and a browser then draws any control without its own colours dark grey, so
// the fields came out dark inside the white card (carl for everyone, HR and insure in dark mode, with HR's own input
// colour making typed text near-black on dark grey). So the form says it is light, and its fields carry their own
// background and text colour, whatever the page around them declares or its CSS sets.
const s = {
  root: { colorScheme: 'light' },
  h1: { fontSize: 22, fontWeight: 700, color: '#0F172A', margin: '0 0 8px', outline: 'none' },
  sub: { fontSize: 14, color: '#475569', lineHeight: 1.55, margin: '0 0 16px' },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 6 },
  input: { width: '100%', boxSizing: 'border-box', padding: '9px 11px', fontSize: 14, border: '1px solid #CBD5E1', borderRadius: 6, fontFamily: 'inherit', background: '#fff', color: '#0F172A' },
  field: { marginBottom: 14 },
  radio: { display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 14, color: '#1E293B', marginBottom: 6, cursor: 'pointer' },
  button: { width: '100%', padding: '10px 14px', fontSize: 14, fontWeight: 600, background: NAVY, color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit' },
  error: { background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', borderRadius: 6, padding: '9px 11px', fontSize: 13, marginBottom: 14 },
  reset: { background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 6, padding: '9px 11px', fontSize: 13, color: '#334155', marginBottom: 16, lineHeight: 1.5 },
  link: { color: NAVY, fontWeight: 600 },
  back: { display: 'block', textAlign: 'center', marginTop: 16, fontSize: 13, color: NAVY },
};

// A link this form draws must stay on the app's own site: a path starting with one '/'. Anything else (another
// site, '//host', 'javascript:') is dropped, so a caller that ever passes a value it did not write cannot turn the
// form's links into a redirect or a script. Exported for the tests.
export function sameSitePath(href, fallback = null) {
  return typeof href === 'string' && /^\/(?![\/\\])[^\s]*$/.test(href) ? href : fallback;
}

// EXPORTED FOR TESTS AND FOR APPS THAT HOLD THE STATE THEMSELVES: every word a person reads is drawn here.
export function LoginHelpView({ email, problem, detail, busy, error, sent, resetHref: rawReset, signInHref: rawSignIn = '/login', onEmail, onProblem, onDetail, onSubmit, headingRef }) {
  const resetHref = sameSitePath(rawReset);
  const signInHref = sameSitePath(rawSignIn, '/login');
  if (sent) {
    return (
      <div style={s.root}>
        <h1 ref={headingRef} tabIndex={-1} style={s.h1}>Request sent</h1>
        <p role="status" style={s.sub}>{CONFIRMATION}</p>
        <a href={signInHref} style={s.back}>Back to sign in</a>
      </div>
    );
  }
  return (
    <div style={s.root}>
      <h1 ref={headingRef} tabIndex={-1} style={s.h1}>Help signing in</h1>
      <p style={s.sub}>{INTRO}</p>
      {resetHref ? (
        <p style={s.reset}>
          Forgot your password? <a href={resetHref} style={s.link}>Reset it yourself</a>, which is usually quickest.
        </p>
      ) : null}
      {error ? <div role="alert" style={s.error}>{error}</div> : null}
      <form onSubmit={onSubmit} noValidate={false}>
        <div style={s.field}>
          <label htmlFor="login-help-email" style={s.label}>Email you sign in with</label>
          <input id="login-help-email" type="email" autoComplete="email" required style={s.input}
            value={email} onChange={(e) => onEmail(e.target.value)} />
        </div>
        <fieldset style={{ ...s.field, border: 'none', padding: 0, margin: '0 0 14px' }}>
          <legend style={s.label}>What is stopping you?</legend>
          {PROBLEMS.map((p) => (
            <label key={p.value} style={s.radio}>
              <input type="radio" name="login-help-problem" value={p.value} required
                checked={problem === p.value} onChange={() => onProblem(p.value)} />
              <span>{p.label}</span>
            </label>
          ))}
        </fieldset>
        <div style={s.field}>
          <label htmlFor="login-help-detail" style={s.label}>Anything else we should know (optional)</label>
          <textarea id="login-help-detail" rows={3} maxLength={DETAIL_MAX} style={{ ...s.input, resize: 'vertical' }}
            value={detail} onChange={(e) => onDetail(e.target.value)}
            placeholder="For example, the message you saw. Never your password." />
        </div>
        <button type="submit" disabled={busy} style={{ ...s.button, opacity: busy ? 0.7 : 1 }}>
          {busy ? 'Sending…' : 'Send to the Start Today team'}
        </button>
      </form>
      <a href={signInHref} style={s.back}>Back to sign in</a>
    </div>
  );
}

export function LoginHelpForm({ resetHref, signInHref = '/login', endpoint = '/api/auth/login-help' }) {
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const [detail, setDetail] = useState('');
  const [signinError, setSigninError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const headingRef = useRef(null);

  // What the sign-in page handed over (rememberForHelp): the address typed there and the code the sign-in answered.
  useEffect(() => {
    try {
      const h = JSON.parse(sessionStorage.getItem(HANDOFF_KEY) || 'null');
      if (h && typeof h.email === 'string') setEmail(h.email);
      if (h && typeof h.error === 'string') setSigninError(h.error);
    } catch { /* nothing handed over */ }
  }, []);

  // The confirmation replaces the form, so focus moves to its heading; otherwise it is left on a button that is gone.
  useEffect(() => { if (sent && headingRef.current) headingRef.current.focus(); }, [sent]);

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, problem, detail, signin_error: signinError }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) { setError(data.error_label || UNAVAILABLE); return; }
      try { sessionStorage.removeItem(HANDOFF_KEY); } catch { /* fine */ }
      setSent(true);
    } catch {
      setError(UNAVAILABLE);
    } finally {
      setBusy(false);
    }
  }

  return (
    <LoginHelpView email={email} problem={problem} detail={detail} busy={busy} error={error} sent={sent}
      resetHref={resetHref} signInHref={signInHref} headingRef={headingRef}
      onEmail={setEmail} onProblem={setProblem} onDetail={setDetail} onSubmit={onSubmit} />
  );
}

/**
 * Call from the sign-in page's "Get help" link, so the form opens with the address already typed and knows what the
 * sign-in answered. Kept in sessionStorage for this tab only, never the URL.
 *
 *   <a href="/login/help" onClick={() => rememberForHelp(email, errorCode)}>Get help</a>
 */
export function rememberForHelp(email, error) {
  try {
    sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({
      email: typeof email === 'string' ? email : '',
      error: typeof error === 'string' ? error : null,
    }));
  } catch { /* the form still works empty */ }
}
