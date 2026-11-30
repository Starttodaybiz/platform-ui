// The login-help handler keeps its promises: an accepted request reaches the database with exactly what it needs and
// the caller's IP only as an HMAC; the answer names no account, whatever the database says beside ok; malformed input
// is refused before the database; a failure is "try again", never success; no secret means no call.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createLoginHelpHandler } from '../src/login-help/server.js';
import { CONFIRMATION, UNAVAILABLE, DETAIL_MAX, refusalLabel } from '../src/login-help/words.js';

const SECRET = 'a-server-secret-for-tests-only-0123456789';
const calls = [];
let answer = { ok: true };
const submit = async (p) => { calls.push(p); if (answer instanceof Error) throw answer; return answer; };
const handler = createLoginHelpHandler({ portal: 'hr', secret: () => SECRET, submit });
const reset = () => { calls.length = 0; answer = { ok: true }; };
const post = (body, headers = {}, h = handler) => h(new Request('https://hr.invalid/api/auth/login-help', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-real-ip': '203.0.113.7', 'user-agent': 'TestBrowser/1.0', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
}));
const GOOD = { email: '  Person@Example.test ', problem: 'lost_authenticator', detail: ' New phone. ', signin_error: 'mfa_required' };
const hmac = (ip) => createHmac('sha256', SECRET).update(`login-help:${ip}`).digest('hex');

test('an accepted request reaches the database with what it needs, and the answer names no account', async () => {
  reset();
  const res = await post(GOOD);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, message: CONFIRMATION });
  assert.deepEqual(calls[0], {
    p_portal: 'hr', p_email: 'person@example.test', p_problem: 'lost_authenticator', p_detail: 'New phone.',
    p_signin_error: 'mfa_required', p_user_agent: 'TestBrowser/1.0', p_requester_key: hmac('203.0.113.7'),
  });
  assert.ok(!JSON.stringify(calls[0]).includes('203.0.113.7'), 'the raw IP never leaves the app');

  reset(); answer = { ok: true, account_found: true, request_id: 'x' };
  assert.deepEqual(await (await post(GOOD)).json(), { ok: true, message: CONFIRMATION }, 'nothing the database adds is passed on');

  reset();
  await post({ ...GOOD, signin_error: '<script>' }, { 'x-real-ip': '', 'x-forwarded-for': '198.51.100.9, 10.0.0.1' });
  assert.equal(calls[0].p_requester_key, hmac('198.51.100.9'));
  assert.equal(calls[0].p_signin_error, null);
});

test('malformed input is refused with a sentence before any database call', async () => {
  for (const [input, code] of [
    [{ ...GOOD, email: 'nope' }, 'bad_email'], [{ ...GOOD, problem: 'make_me_admin' }, 'bad_problem'],
    [{ ...GOOD, detail: 'x'.repeat(DETAIL_MAX + 1) }, 'detail_too_long'], ['not json', 'bad_email'],
  ]) {
    reset();
    const res = await post(input);
    assert.equal(res.status, 400, code);
    const body = await res.json();
    assert.equal(body.error, code);
    assert.equal(body.error_label, refusalLabel(code));
    assert.equal(calls.length, 0);
  }
});

test('a database refusal about the input is worded; anything else is "try again", never success', async () => {
  reset(); answer = { ok: false, error: 'bad_email' };
  assert.equal((await post(GOOD)).status, 400);
  for (const a of [{ ok: false, error: 'unknown_portal' }, null, { message: 'boom' }, new Error('network down')]) {
    reset(); answer = a;
    const res = await post(GOOD);
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error_label, UNAVAILABLE);
  }
});

test('no secret, or a short one, stops the handler before it calls anything', async () => {
  for (const s of [undefined, '', 'short']) {
    reset();
    const h = createLoginHelpHandler({ portal: 'hr', secret: () => s, submit });
    assert.equal((await post(GOOD, {}, h)).status, 503);
    assert.equal(calls.length, 0);
  }
  assert.throws(() => createLoginHelpHandler({ portal: 'Not A Key', secret: SECRET, submit }));
  assert.throws(() => createLoginHelpHandler({ portal: 'hr', secret: SECRET }));
});
