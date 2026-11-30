// A page with the dialog shapes the apps use: a form that closes on a backdrop click, a form that
// must not (it holds typed input), and a detail view with a named close button.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog, DialogClose } from '../src/dialog/index.js';

function App() {
  const [open, setOpen] = useState(null);
  const close = () => setOpen(null);
  return (
    <div style={{ padding: 24 }}>
      <button id="open-form" onClick={() => setOpen('form')}>Open form</button>{' '}
      <button id="open-sticky" onClick={() => setOpen('sticky')}>Open sticky form</button>{' '}
      <button id="open-detail" onClick={() => setOpen('detail')}>Open detail</button>{' '}
      <button id="open-autofocus" onClick={() => setOpen('autofocus')}>Open confirm</button>
      <div style={{ height: 3000 }}>tall page, so scroll lock is observable</div>
      {open === 'form' && (
        <Dialog label="Add employee" onClose={close} width={520} style={{ padding: 24 }}>
          <input aria-label="First name" /> <input aria-label="Last name" /> <select aria-label="Type"><option>A</option></select>
          <button onClick={close}>Cancel</button> <button>Save</button>
        </Dialog>
      )}
      {open === 'sticky' && (
        <Dialog label="Report incident" onClose={close} dismissOnBackdrop={false} style={{ padding: 24 }}>
          <input aria-label="Title" /> <textarea aria-label="Description" /> <button onClick={close}>Cancel</button>
        </Dialog>
      )}
      {open === 'detail' && (
        <Dialog label="Test Person" onClose={close} width={720} style={{ padding: 24 }}>
          <DialogClose /> <a href="#x">A link</a> <button>Edit</button>
        </Dialog>
      )}
      {open === 'autofocus' && (
        <Dialog label="Confirm write" onClose={close} width={420} style={{ padding: 24 }}>
          <button onClick={close}>Cancel</button> <button autoFocus>Confirm</button>
        </Dialog>
      )}
    </div>
  );
}
createRoot(document.getElementById('root')).render(<App />);
