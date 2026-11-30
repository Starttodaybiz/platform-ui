// Builds test/login-help.fixture.jsx and checks the help form in Chromium, driven by the keyboard and the mouse as a
// person would: what it says, how it is labelled, what it sends, and what it shows after. Exits non-zero on failure.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out-login-help');
mkdirSync(out, { recursive: true });
await build({
  entryPoints: [join(here, 'login-help.fixture.jsx')], bundle: true, outfile: join(out, 'app.js'), jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error',
});
writeFileSync(join(out, 'index.html'), '<!doctype html><html lang="en"><body style="background:#1E3A5F"><div id="root"></div><script src="app.js"></script></body></html>');
// An app whose layout declares a dark colour scheme (carl, mga, Brokers, Platform-Admin say "dark"; HR, insure, C2C,
// prohr say "light dark") and whose own CSS colours inputs. The form still sits in a white card there.
writeFileSync(join(out, 'dark.html'), '<!doctype html><html lang="en"><head><meta name="color-scheme" content="dark"><style>input,textarea{color:rgb(26,25,23)}</style></head><body style="background:#1E3A5F"><div id="root"></div><script src="app.js"></script></body></html>');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
// The form's props, as an app writes them in its source, set before the page's script runs.
await page.addInitScript(() => { window.__props = JSON.parse(localStorage.getItem('__props') || '{}'); });
const withProps = async (props) => {
  await page.goto(url());
  await page.evaluate((p) => localStorage.setItem('__props', JSON.stringify(p)), props);
  await page.reload();
  await page.waitForSelector('#login-help-email');
};
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const url = (q = '') => 'file://' + join(out, 'index.html') + q;
const failures = [];
const expect = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); };
const press = async (k) => { await page.keyboard.press(k); await page.waitForTimeout(40); };

// 1. What it says and how it is labelled.
await withProps({ resetHref: '/forgot-password' });
expect(await page.locator('h1').textContent() === 'Help signing in', 'the heading says what the page is');
expect(await page.getByLabel('Email you sign in with').count() === 1, 'the address field is labelled');
expect(await page.getByRole('group', { name: 'What is stopping you?' }).count() === 1, 'the choices are a group named by its question');
for (const name of ['I forgot my password', 'I lost my authenticator app or my backup codes', 'Something else']) {
  expect(await page.getByRole('radio', { name }).count() === 1, `the choice "${name}" is a named radio`);
}
expect(await page.locator('input[type=password]').count() === 0, 'there is no password field');
expect((await page.textContent('body')).includes('We will never ask for your password, so do not put it here.'), 'it tells the person, in visible text, not to send their password');
expect((await page.getAttribute('#login-help-detail', 'placeholder')).includes('Never your password'), 'and says so again where they type');
expect(await page.getByRole('link', { name: 'Reset it yourself' }).getAttribute('href') === '/forgot-password', 'the app\'s own reset is offered first');

// 2. A refusal is announced and keeps what was typed; a keyboard-only person can fill and send it.
await page.evaluate(() => { window.__answer = [503, { ok: false, error: 'unavailable', error_label: 'We could not take your request just now. Please try again in a few minutes.' }]; });
await page.focus('#login-help-email');
await page.keyboard.type('person@example.test');
await press('Tab'); await press('Space');
await page.focus('#login-help-detail'); await page.keyboard.type('New phone.');
await page.focus('button[type=submit]'); await press('Enter');
await page.waitForSelector('[role=alert]');
expect((await page.textContent('[role=alert]')).includes('try again'), 'a failure is announced as an alert, not as success');
expect(await page.inputValue('#login-help-email') === 'person@example.test', 'the form keeps what was typed after a failure');

// 3. Accepted: the confirmation replaces the form, focus moves to its heading, and the handoff is cleared.
await page.evaluate(() => { window.__answer = [200, { ok: true }]; sessionStorage.setItem('st_login_help', '{"email":"x"}'); });
await page.focus('button[type=submit]'); await press('Enter');
await page.waitForSelector('[role=status]');
expect(await page.locator('form').count() === 0, 'the confirmation replaces the form');
expect(await page.evaluate(() => document.activeElement.tagName === 'H1' && document.activeElement.textContent === 'Request sent'), 'focus moves to the confirmation heading');
expect(await page.evaluate(() => sessionStorage.getItem('st_login_help')) === null, 'the handoff is cleared once sent');
const sentBody = await page.evaluate(() => window.__posts[window.__posts.length - 1]);
expect(sentBody.url === '/api/auth/login-help' && sentBody.body.email === 'person@example.test' && sentBody.body.problem === 'forgot_password' && sentBody.body.detail === 'New phone.',
  'it posts the address, the choice and the detail to the app\'s own route');
expect(!('password' in sentBody.body), 'it never sends a password field');

// 4. The handoff from the sign-in page fills the address and carries the sign-in's error code; no reset link when the app has none.
await withProps({});
await page.evaluate(() => { window.rememberForHelp('handed@example.test', 'invalid_credentials'); });
await page.reload(); await page.waitForSelector('#login-help-email'); await page.waitForTimeout(100);
expect(await page.inputValue('#login-help-email') === 'handed@example.test', 'the address typed on the sign-in page is filled in');
expect(await page.getByRole('link', { name: 'Reset it yourself' }).count() === 0, 'no reset link when the app has none');
expect(page.url().endsWith('index.html'), 'nothing about the person is in the URL');
await page.getByRole('radio', { name: 'Something else' }).check();
await page.click('button[type=submit]'); await page.waitForSelector('[role=status]');
expect(await page.evaluate(() => window.__posts[window.__posts.length - 1].body.signin_error) === 'invalid_credentials', 'the sign-in\'s error code goes with the request');

// 5. A link the form draws stays on the app's own site: another site, '//host' or 'javascript:' is dropped.
await withProps({ resetHref: 'javascript:alert(1)', signInHref: '//evil.example/login' });
expect(await page.getByRole('link', { name: 'Reset it yourself' }).count() === 0, 'a javascript: reset link is dropped');
expect(await page.getByRole('link', { name: 'Back to sign in' }).getAttribute('href') === '/login', 'a sign-in link to another site falls back to /login');
await withProps({ resetHref: 'https://evil.example/reset' });
expect(await page.getByRole('link', { name: 'Reset it yourself' }).count() === 0, 'a reset link to another site is dropped');

// 6. On a page that declares a dark colour scheme, with the person's system in dark mode, the fields are still light
//    with dark text: the form is drawn for a white card. Before this, the browser drew them dark grey (rgb 59,59,59).
await page.emulateMedia({ colorScheme: 'dark' });
await page.goto(url().replace('index.html', 'dark.html'));
await page.evaluate(() => localStorage.setItem('__props', '{}'));
await page.reload(); await page.waitForSelector('#login-help-email');
const look = (sel) => page.$eval(sel, (e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, color: c.color, scheme: c.colorScheme }; });
for (const [sel, what] of [['#login-help-email', 'the address field'], ['#login-help-detail', 'the detail box']]) {
  const c = await look(sel);
  expect(c.bg === 'rgb(255, 255, 255)', `${what} is white on a dark-scheme page (${c.bg})`);
  expect(c.color === 'rgb(15, 23, 42)', `${what} types dark text on a dark-scheme page (${c.color})`);
}
const radio = await look('input[type=radio]');
expect(radio.scheme === 'light', `the choices draw light on a dark-scheme page (${radio.scheme})`);
await page.emulateMedia({ colorScheme: 'light' });

expect(errors.length === 0, `no page errors (${errors.join(' | ')})`);
await browser.close();
if (failures.length) { console.error(`\n${failures.length} failed`); process.exit(1); }
console.log('\nall login-help checks passed');
