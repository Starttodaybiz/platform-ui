# @start-today/platform-ui

Shared UI primitives for the Start Today apps. Today it holds one: an accessible, centred **Dialog**
built on [Base UI](https://base-ui.com).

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

## Develop

```bash
npm install
npx playwright install chromium
npm test
```
