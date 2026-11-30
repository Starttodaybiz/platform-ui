# @start-today/platform-ui

Shared UI primitives for the Start Today apps: an accessible, centred **Dialog** built on
[Base UI](https://base-ui.com), and the **"Help signing in"** form every sign-in page links to.

This repository is public on purpose, so every app's CI and Vercel build can install it without a
token. It holds generic UI code only, with no business logic, data or credentials. Keep it that way:
anything app-specific belongs in the app or in a private package.

## Why it exists

Each app used to hand-build its own overlays, and almost none trapped focus, closed on Escape or
returned focus to the button that opened them. Many were edge drawers, which the platform's UI
standards ban. One shared component means a fix lands once and reaches every app through a pin bump.

What the Dialog guarantees (each item is checked by `npm test` in Chromium):

- `role="dialog"`, named by `label`; the page behind is hidden from assistive technology
- focus moves inside on open and back to the opener on close
- Tab and Shift+Tab stay inside
- Escape closes it; a backdrop click closes it unless `dismissOnBackdrop={false}`, and focus stays
  inside when it does not close
- the page behind does not scroll
- it is centred, never pinned to an edge
- Base UI loads lazily, so it adds about 1 kB to a page's first-load JavaScript instead of about 22 kB

## Use it in an app

1. Add the dependency, **pinned to a commit SHA**:

   ```json
   "@start-today/platform-ui": "github:Starttodaybiz/platform-ui#<sha>"
   ```

2. Let Next compile it (it ships JSX source), in `next.config.js`:

   ```js
   transpilePackages: ['@start-today/platform-ui'],
   ```

3. Replace a hand-built overlay. Keep the pattern the app already has, rendering it when open:

   ```jsx
   import { Dialog, DialogClose } from '@start-today/platform-ui/dialog';

   {open && (
     <Dialog label="Add employee" onClose={() => setOpen(false)} width={520}>
       …the panel's existing content…
     </Dialog>
   )}
   ```

   Remove the old backdrop `div` and the panel `div`, along with their `onClick={onClose}` and
   `stopPropagation`. Move the panel's background, padding and layout into `style`. Give icon-only
   close buttons `aria-label="Close"`, or use `<DialogClose />`.

| prop | default | |
|---|---|---|
| `label` | required | the accessible name; use the visible heading's words |
| `onClose` | required | called on Escape, a backdrop click and `DialogClose` |
| `width` | `560` | max width in px; ~720 for detail views |
| `dismissOnBackdrop` | `true` | `false` for forms that hold typed input |
| `zIndex` | `1100` | for a dialog opened from inside another |
| `style` | | panel styles: background, padding, layout |

### Things that bite

- **Static renders are empty.** The dialog renders through a portal, in the browser only. A test that
  calls `renderToStaticMarkup` on a component wrapped in `Dialog` gets nothing back. Split the content
  into its own component and render that.
- **`autoFocus` is fine.** A child with `autoFocus` gets the first focus, and focus still returns to
  the opener on close. Before 0.1.1 it did not: focus went to an earlier dialog's opener or to
  `<body>`. If an app removed `autoFocus` to work around that, it can put it back after bumping the pin.
- **SVG openers get focus back.** A chart's `<g role="button" tabindex="0">` or `<circle tabindex="0">`
  can open a dialog, and focus returns to it on close. Before 0.1.2 it did not: Base UI 1.9.0 only
  returns focus to an `HTMLElement`, so focus went to `<body>`. The dialog now focuses an SVG opener
  itself after it unmounts, unless something else has taken focus by then.
- **Probe timing.** Base UI returns focus to the dialog on the next animation frame. A test that
  presses Tab faster than that will report focus escaping when it has not. Wait about 60 ms per key.

## Help signing in

Someone who cannot sign in asks for help from the app's own sign-in page. The request lands in
`public.login_help_requests` through `public.fn_login_help_submit`, and a Start Today person works it on the
compliance workstation's **Login Help** tab, replying from their own mail or phone. Nothing is emailed.

What it guarantees (checked by `npm test`, the form in Chromium):

- it never says whether an address has an account: one confirmation for every accepted request, whatever the
  database answers beside `ok`
- it never asks for or sends a password; the caller's IP reaches the database only as an HMAC
- a failure is announced as an alert and asks the person to try again; it is never shown as success
- the confirmation replaces the form and takes focus; the address typed on the sign-in page carries over through
  `sessionStorage`, never the URL
- where the app has its own "Forgot password" page, the form offers it first
- its fields are white with dark text even on a page that declares a dark colour scheme (`<meta name="color-scheme"
  content="dark">` or `"light dark"`) or colours inputs in its own CSS: it is drawn for a white card

Three pieces in an app:

1. **The route**, `app/api/auth/login-help/route.js` (public: nobody who needs it has a session):

   ```js
   import { createLoginHelpHandler } from '@start-today/platform-ui/login-help/server';
   export const POST = createLoginHelpHandler({
     portal: 'hr',                                   // the app's key in fn_login_help_submit
     secret: () => process.env.SESSION_SECRET,       // any server secret, 16+ characters; only HMACs the IP
     submit: async (params) => {                     // the service-key call, answering the function's jsonb
       const { data, error } = await supabaseAdmin().rpc('fn_login_help_submit', params);
       return error ? null : data;
     },
   });
   ```

2. **The page**, `app/login/help/page.jsx`, inside the app's own sign-in card:

   ```jsx
   'use client';
   import { LoginHelpForm } from '@start-today/platform-ui/login-help';
   export default function Page() { return <AuthCard><LoginHelpForm resetHref="/forgot-password" /></AuthCard>; }
   ```

3. **The link** on the sign-in page, in place of any email address:

   ```jsx
   import { rememberForHelp } from '@start-today/platform-ui/login-help';
   Trouble signing in? <a href="/login/help" onClick={() => rememberForHelp(email, errorCode)}>Get help</a>
   ```

An app's key must be in `fn_login_help_submit`'s list, or every request is answered "try again".

## Cards that open something: `cardButton`

A card, tile or row that opens a dialog is usually a `<div onClick>`, because it holds block layout a `<button>` may
not contain. Tab skips a bare `<div onClick>`, and it ignores Enter and Space, so keyboard users can't open it.
Spread `cardButton` onto it instead of `onClick`:

```jsx
import { cardButton } from '@start-today/platform-ui/card-button';

<div {...cardButton(() => setSelected(row))} style={…}>…</div>
```

That gives it `role="button"`, `tabIndex={0}` and `aria-haspopup="dialog"`. Enter activates it on keydown, and Space
on keyup without scrolling the page. Keys typed in a field inside the card are left alone, and keyboard focus gets a
visible outline. Its accessible name is its visible text.

- **No handler, no button.** `cardButton(undefined)` returns `{}`. A shared tile that is only sometimes clickable can
  always spread it and stays a plain div when it has nothing to do.
- **Navigating rows:** `cardButton(go, { opens: null })` claims no popup.
- **Plain JavaScript, no JSX,** so bare-Node tests can import it.
- Spread it **before** any `style` or `className` you set, so yours win. Don't also pass your own `onClick`.

`npm test` checks every point above in Chromium (`test/card-button.browser.mjs`).

## Dates on file, and what day it is: `dates`

```js
import { localeDay, todayInBusinessZone, isPastDue, daysUntil } from '@start-today/platform-ui/dates';

localeDay(row.due_date)                                   // '2026-03-15' → "3/15/2026" in every time zone
localeDay('2026-03', 'en-US', { month: 'long', year: 'numeric' })   // "March 2026"
todayInBusinessZone()                                     // the day in America/Chicago, browser or server
isPastDue(row.due_date)                                   // overdue only once the due day has passed in Chicago
```

- **`localeDay(value, locale, options)`** replaces `new Date(value).toLocaleDateString(locale, options)`. A bare
  `YYYY-MM-DD` or `YYYY-MM` (Postgres `date` columns, month keys) reads as written. Before, west of UTC they showed
  the day or month before. A timestamp or a `Date` is formatted exactly as before, so it's safe without knowing the
  column type.
- **`todayInBusinessZone()`** replaces `new Date().toISOString().slice(0, 10)`, which is the UTC day and already
  tomorrow in US evenings. The business time zone is **America/Chicago**, decided by the owner on 2026-11-30. Use it
  for date-input defaults and every due-today, overdue or days-left check, in client and server code alike.
- `dayInZone(instant, tz)`, `daysBetween(a, b)`, `daysUntil(due)` and `isPastDue(due)` do deadline arithmetic on day
  strings, so there's no time-zone drift. A deadline is not overdue on its own day.
- **Testing:** CI runners are UTC, where the day-before bug cannot be seen. Run date tests with `process.env.TZ` set to a
  US zone (`test/dates.test.mjs` runs every check in five zones, including a control that reproduces the bug).

## Develop

```bash
npm install
npx playwright install chromium
npm test
```
