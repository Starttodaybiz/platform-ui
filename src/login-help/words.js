// HELP SIGNING IN: the words and the rules the form and the server handler share.
//
// A request goes from an app's /login/help page to its own route (see ./server.js), which passes it to the
// database function public.fn_login_help_submit. A Start Today person works it on the compliance workstation's
// Login Help tab and replies from their own mail or phone. Nothing is emailed by any of this.
//
// NOTHING HERE MAY SAY WHETHER AN ADDRESS HAS AN ACCOUNT. The form shows one confirmation for every accepted request
// and the handler gives one answer, whatever the database knows. Otherwise the form would tell a stranger who has an
// account. The password is never asked for and never sent.

export const PROBLEMS = [
  { value: 'forgot_password', label: 'I forgot my password' },
  { value: 'link_expired', label: 'My set-up or reset link has expired or does not work' },
  { value: 'lost_authenticator', label: 'I lost my authenticator app or my backup codes' },
  { value: 'other', label: 'Something else' },
];
const PROBLEM_VALUES = new Set(PROBLEMS.map((p) => p.value));

export const DETAIL_MAX = 1000; // fn_login_help_submit refuses more.

export const INTRO =
  'Tell us what is stopping you from signing in. A person on the Start Today team will get back to you at the ' +
  'address you give. We will never ask for your password, so do not put it here.';

export const CONFIRMATION =
  'Thank you. Your request has reached the Start Today team, and a person will get back to you at the address you ' +
  'gave. If you do not hear from us within two business days, send the form again.';

export const UNAVAILABLE = 'We could not take your request just now. Please try again in a few minutes.';

const REFUSALS = {
  bad_email: 'Enter the email address you sign in with.',
  bad_problem: 'Choose what is stopping you from signing in.',
  detail_too_long: `Keep the details under ${DETAIL_MAX.toLocaleString('en-US')} characters.`,
};
export function refusalLabel(code) { return REFUSALS[code] || UNAVAILABLE; }

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// The same rules fn_login_help_submit applies, checked first so a mistake is answered without a database call.
// Returns { ok: true, value } or { ok: false, error }.
export function readRequest(body) {
  const b = body && typeof body === 'object' ? body : {};
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const problem = typeof b.problem === 'string' ? b.problem.trim() : '';
  const detail = typeof b.detail === 'string' ? b.detail.trim() : '';
  const signinError = typeof b.signin_error === 'string' && /^[a-z_]{1,60}$/.test(b.signin_error) ? b.signin_error : null;
  if (!email || email.length > 254 || !EMAIL.test(email)) return { ok: false, error: 'bad_email' };
  if (!PROBLEM_VALUES.has(problem)) return { ok: false, error: 'bad_problem' };
  if (detail.length > DETAIL_MAX) return { ok: false, error: 'detail_too_long' };
  return { ok: true, value: { email, problem, detail: detail || null, signin_error: signinError } };
}

// What the sign-in page hands the help page when someone follows "Get help": the address they typed and the code the
// sign-in answered with. sessionStorage, this tab only, never the URL, where it would reach logs.
export const HANDOFF_KEY = 'st_login_help';
