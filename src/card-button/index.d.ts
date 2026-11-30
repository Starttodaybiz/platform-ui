import type * as React from 'react';

export interface CardButtonProps {
  role: 'button';
  tabIndex: 0;
  'data-st-card-button': '';
  'aria-haspopup'?: 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | 'true';
  onClick: (e: React.MouseEvent) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onKeyUp: (e: React.KeyboardEvent) => void;
}

/**
 * Props that make a clickable card, tile or row behave like a button: focusable, announced as a button, opened by
 * Enter and Space, with a visible focus outline. Returns `{}` when `onActivate` is not a function.
 * `opens` sets aria-haspopup (default 'dialog'); pass `null` for a card that navigates instead.
 */
export declare function cardButton(
  onActivate: ((e: React.SyntheticEvent) => void) | undefined | null | false,
  options?: { opens?: CardButtonProps['aria-haspopup'] | null },
): CardButtonProps | Record<string, never>;
