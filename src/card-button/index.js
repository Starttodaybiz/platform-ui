// A CARD, TILE OR ROW THAT OPENS SOMETHING, REACHABLE AND USABLE FROM THE KEYBOARD.
//
// Cards that open a detail dialog are usually <div>s with an onClick, because they hold block layout that a <button>
// may not contain. A bare <div onClick> is skipped by Tab and ignores Enter and Space, so a keyboard user can open
// none of them. Spread these props onto the element to make it behave as a native button does:
//
//   - role="button" and tabIndex 0, so it is announced as a button and Tab stops on it
//   - aria-haspopup="dialog" when it opens a dialog (the default; pass { opens: null } for one that navigates)
//   - Enter activates on keydown; Space activates on keyup and does not scroll the page
//   - keys pressed on something inside the card (an input, a nested button) are left alone
//   - a visible focus outline (WCAG 2.4.7), from a small stylesheet the helper adds once
//
// Its accessible name is its visible text, as for a button.
//
//   import { cardButton } from '@start-today/platform-ui/card-button';
//   <div {...cardButton(() => setSelected(row))} style={…}>…</div>
//
// With no handler it returns no props at all, so a shared tile that is only sometimes clickable can always spread
// it: `<div {...cardButton(onClick)}>` is a plain div when onClick is undefined, never a button that does nothing.
//
// First written in carl (Starttodaybiz/carl#43); shared here so every app uses one tested version.

const STYLE_ID = 'st-card-button-css';
const CSS =
  '[data-st-card-button]{cursor:pointer}' +
  '[data-st-card-button]:focus-visible{outline:2px solid #2563EB;outline-offset:2px}';

function ensureStyle() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = CSS;
  document.head.appendChild(el);
}

export function cardButton(onActivate, { opens = 'dialog' } = {}) {
  if (typeof onActivate !== 'function') return {};
  ensureStyle();
  const own = (e) => e.target === e.currentTarget;
  const props = {
    role: 'button',
    tabIndex: 0,
    'data-st-card-button': '',
    onClick: onActivate,
    onKeyDown: (e) => {
      if (!own(e)) return;
      if (e.key === 'Enter') { e.preventDefault(); onActivate(e); }
      else if (e.key === ' ') e.preventDefault();
    },
    onKeyUp: (e) => {
      if (own(e) && e.key === ' ') { e.preventDefault(); onActivate(e); }
    },
  };
  if (opens) props['aria-haspopup'] = opens;
  return props;
}
