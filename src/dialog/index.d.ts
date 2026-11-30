import type * as React from 'react';

export interface DialogProps {
  /** Called on Escape, on a backdrop click (unless disabled), and by any DialogClose inside. */
  onClose: () => void;
  /** The dialog's accessible name. Use the same words as its visible heading. */
  label: string;
  children?: React.ReactNode;
  /** Max width in px. The locked pattern is ~720 for detail views; forms are narrower. Default 560. */
  width?: number;
  /** False keeps the dialog open on a backdrop click (forms holding typed input). Escape still closes. */
  dismissOnBackdrop?: boolean;
  /** Stacking order, for a dialog opened from inside another one. Default 1100. */
  zIndex?: number;
  /** Extra styles for the panel: padding, background, layout. */
  style?: React.CSSProperties;
}

export declare const Dialog: React.ComponentType<DialogProps>;

export declare const DialogClose: React.ComponentType<{
  style?: React.CSSProperties;
  children?: React.ReactNode;
}>;
