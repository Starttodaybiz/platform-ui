'use client';
/**
 * The public entry point for the shared dialog. It is deliberately thin: it loads the Base UI
 * implementation (./DialogImpl.jsx) lazily, so Base UI (~22 kB) is not in any page's first-load JS.
 * Otherwise every page that imports a modal pays for it, even when the modal is never opened.
 *
 * So the first open does not wait on the network, the implementation is fetched in the background
 * once the browser is idle after the page loads.
 *
 * Usage, the pattern every app already has — render it when open, pass onClose:
 *
 *   import { Dialog, DialogClose } from '@start-today/platform-ui/dialog';
 *   {open && <Dialog label="Add employee" onClose={() => setOpen(false)}>…</Dialog>}
 */
import React, { useState } from 'react';
import dynamic from 'next/dynamic';

const load = () => import('./DialogImpl.jsx');

const DialogLazy = dynamic(() => load().then((m) => m.Dialog), { ssr: false, loading: () => null });

/**
 * Records which element had focus when the dialog first rendered: the button that opened it. That
 * has to happen here, synchronously, before the lazy implementation mounts. By then an `autoFocus`
 * child has already moved focus inside, and Base UI would return focus to whatever it saw before
 * that, an earlier dialog's opener or <body>. Found in the lender rollout; covered by test/'autofocus'.
 */
export function Dialog(props) {
  const [opener] = useState(() => (typeof document !== 'undefined' ? document.activeElement : null));
  return <DialogLazy {...props} opener={opener} />;
}
export const DialogClose = dynamic(() => load().then((m) => m.DialogClose), { ssr: false, loading: () => null });

if (typeof window !== 'undefined') {
  const idle = window.requestIdleCallback ?? ((cb) => { setTimeout(cb, 1500); });
  idle(() => { void load(); });
}
