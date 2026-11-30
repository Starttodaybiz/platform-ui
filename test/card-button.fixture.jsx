// Cards of the shapes the apps have: a detail card that opens the Dialog, a card with a field inside it, a shared tile
// that is only sometimes clickable, and a row that navigates rather than opening a dialog.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog } from '../src/dialog/index.js';
import { cardButton } from '../src/card-button/index.js';

const Tile = ({ label, onClick }) => (
  <div id={`tile-${label}`} {...cardButton(onClick)} style={{ padding: 12, border: '1px solid #ccc', marginTop: 8 }}>{label}</div>
);

function App() {
  const [open, setOpen] = useState(null);
  const [navigated, setNavigated] = useState(0);
  return (
    <div style={{ padding: 24 }}>
      <button id="before">Before</button>
      <div id="card" {...cardButton(() => setOpen('card'))} style={{ padding: 16, border: '1px solid #ccc', marginTop: 8 }}>
        <strong>Acme LLC</strong><div>Opens the company detail</div>
      </div>
      <div id="card-with-field" {...cardButton(() => setOpen('field'))} style={{ padding: 16, border: '1px solid #ccc', marginTop: 8 }}>
        Notes <input id="inner-input" aria-label="Note" />
      </div>
      <Tile label="clickable" onClick={() => setOpen('tile')} />
      <Tile label="static" />
      <div id="nav-row" {...cardButton(() => setNavigated((n) => n + 1), { opens: null })} style={{ padding: 12, marginTop: 8 }}>
        Go to the report (navigated {navigated})
      </div>
      <div style={{ height: 3000 }}>tall page, so a Space that scrolls is observable</div>
      {open && (
        <Dialog label={`Detail: ${open}`} onClose={() => setOpen(null)} style={{ padding: 24 }}>
          <button>Inside</button>
        </Dialog>
      )}
    </div>
  );
}
createRoot(document.getElementById('root')).render(<App />);
