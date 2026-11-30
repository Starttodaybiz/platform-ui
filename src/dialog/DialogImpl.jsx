'use client';
/**
 * DialogImpl — the Base UI implementation behind ./Dialog.jsx. Import { Dialog } from
 * '@start-today/platform-ui/dialog', never this file: Dialog.jsx loads it lazily so Base UI is not in
 * any page's first-load JS.
 *
 * Every overlay that shows a detail or asks for input goes through this. It is a centred modal, never
 * an edge drawer, built on Base UI's Dialog so the accessibility behaviour comes from a maintained
 * library rather than being rewritten per modal in every app:
 *
 *   - role="dialog", named by `label`; the page behind is hidden from assistive technology
 *   - Tab and Shift+Tab stay inside the dialog while it is open
 *   - focus moves into the dialog on open, and back to whatever opened it on close
 *   - Escape closes it; a click on the backdrop closes it unless `dismissOnBackdrop` is false
 *   - the page behind it does not scroll
 */
import React from 'react';
import { Dialog as Base } from '@base-ui/react/dialog';

// The entrance animation keys off Base UI's data-starting-style attribute, which an inline style
// cannot target, so the package carries its own small stylesheet instead of asking every app to add
// rules to its globals. Rendered with the dialog; harmless if it appears more than once.
const CSS = `
.st-dialog-backdrop { transition: opacity 0.18s ease; }
.st-dialog-backdrop[data-starting-style], .st-dialog-backdrop[data-ending-style] { opacity: 0; }
.st-dialog-popup { transition: opacity 0.18s ease, transform 0.18s ease; }
.st-dialog-popup[data-starting-style], .st-dialog-popup[data-ending-style] { opacity: 0; transform: translateY(12px) scale(0.98); }
.st-dialog-popup :focus-visible { outline: 2px solid #2563EB; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .st-dialog-backdrop, .st-dialog-popup { transition: none; } }
`;

export function Dialog({
  onClose, label, children, width = 560, dismissOnBackdrop = true, zIndex = 1100, style, opener,
}) {
  // Return focus to the element that opened the dialog, recorded by ./Dialog.jsx before any autoFocus
  // child could move it. Fall back to Base UI's own choice if that element is gone or was <body>.
  const finalFocus = () => (
    opener && opener.isConnected && opener !== opener.ownerDocument.body ? opener : true
  );
  return (
    <Base.Root
      open
      onOpenChange={(open) => { if (!open) onClose(); }}
      disablePointerDismissal={!dismissOnBackdrop}
    >
      <Base.Portal>
        <style>{CSS}</style>
        <Base.Backdrop
          className="st-dialog-backdrop"
          style={{
            position: 'fixed', inset: 0, zIndex,
            background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(5px)',
          }}
        />
        <Base.Viewport
          // A press on the backdrop itself must not move focus. The viewport cannot take focus, so
          // without this the press blurs to <body>: on a dialog that stays open (dismissOnBackdrop
          // false) the next Tab then reaches the page behind. Dismissal is driven by the click.
          onMouseDown={(e) => { if (e.target === e.currentTarget) e.preventDefault(); }}
          style={{
            position: 'fixed', inset: 0, zIndex,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24,
          }}
        >
          <Base.Popup
            aria-label={label}
            finalFocus={finalFocus}
            className="st-dialog-popup"
            style={{
              width: '100%', maxWidth: width, maxHeight: 'calc(100vh - 48px)', overflowY: 'auto',
              background: '#fff', borderRadius: 14, boxShadow: '0 24px 80px rgba(0,0,0,0.25)',
              outline: 'none',
              ...style,
            }}
          >
            {children}
          </Base.Popup>
        </Base.Viewport>
      </Base.Portal>
    </Base.Root>
  );
}

/**
 * A close button that is named for assistive technology. The ✕ glyph alone reads as
 * "multiplication x", which is not a name.
 */
export function DialogClose({ style, children = '✕' }) {
  return (
    <Base.Close
      aria-label="Close"
      style={{
        background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, lineHeight: 1,
        padding: '3px 8px', borderRadius: 6, ...style,
      }}
    >
      {children}
    </Base.Close>
  );
}
