// The server half of help signing in: one handler an app mounts at its own public route.
//
//   // app/api/auth/login-help/route.js
//   import { createLoginHelpHandler } from '@start-today/platform-ui/login-help/server';
//   export const POST = createLoginHelpHandler({
//     portal: 'hr',                                            // the app's key in fn_login_help_submit
//     secret: () => process.env.SESSION_SECRET,                // any server secret; only used for an HMAC
//     submit: async (params) => {                              // call the database with the service key
//       const { data, error } = await supabaseAdmin().rpc('fn_login_help_submit', params);
//       return error ? null : data;                            // the function's jsonb answer, or null
//     },
//   });
//
// PUBLIC BY DESIGN: nobody who needs it has a session. It never says whether an address has an account: every
// accepted request gets the same answer, whatever `submit` returns beside ok. The caller's IP is never sent; the
// database gets an HMAC of it under `secret`, enough to count requests per requester. Nothing is emailed.
import { createHmac } from 'node:crypto';
import { CONFIRMATION, UNAVAILABLE, readRequest, refusalLabel } from './words.js';

// The caller's address as the platform saw it. On Vercel, x-real-ip and the first x-forwarded-for entry are set by
// the platform. Even a spoofed value only moves the per-requester limit: fn_login_help_submit also caps each address
// and the hour's total.
export function clientIp(headers) {
  const real = (headers.get('x-real-ip') || '').trim();
  if (real) return real;
  return (headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}

export function requesterKey(ip, secret) {
  return createHmac('sha256', secret).update(`login-help:${ip}`).digest('hex');
}

const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export function createLoginHelpHandler({ portal, secret, submit }) {
  if (typeof portal !== 'string' || !/^[a-z][a-z0-9-]{1,29}$/.test(portal)) throw new Error('createLoginHelpHandler: portal must be an app key');
  if (typeof submit !== 'function') throw new Error('createLoginHelpHandler: submit must be a function');
  const readSecret = typeof secret === 'function' ? secret : () => secret;

  return async function POST(req) {
    const key = readSecret();
    if (typeof key !== 'string' || key.length < 16) {
      console.error('[login-help] no server secret configured; refusing');
      return json({ ok: false, error: 'server_not_configured', error_label: UNAVAILABLE }, 503);
    }
    const body = await req.json().catch(() => null);
    const read = readRequest(body);
    if (!read.ok) return json({ ok: false, error: read.error, error_label: refusalLabel(read.error) }, 400);

    const v = read.value;
    let result = null;
    try {
      result = await submit({
        p_portal: portal,
        p_email: v.email,
        p_problem: v.problem,
        p_detail: v.detail,
        p_signin_error: v.signin_error,
        p_user_agent: (req.headers.get('user-agent') || '').slice(0, 300) || null,
        p_requester_key: requesterKey(clientIp(req.headers), key),
      });
    } catch (e) {
      console.error('[login-help] submit threw:', String(e && e.message || e).slice(0, 120));
    }
    if (result && result.ok === true) return json({ ok: true, message: CONFIRMATION }, 200);

    const code = result && typeof result.error === 'string' ? result.error : '';
    // A refusal about the input is worded. Anything else (no answer, an unknown app, a database error) is the
    // server's problem: the person is asked to try again, never told it worked.
    if (['bad_email', 'bad_problem', 'detail_too_long'].includes(code)) {
      return json({ ok: false, error: code, error_label: refusalLabel(code) }, 400);
    }
    console.error('[login-help] fn_login_help_submit did not take the request:', code.slice(0, 80) || 'no answer');
    return json({ ok: false, error: 'unavailable', error_label: UNAVAILABLE }, 503);
  };
}
