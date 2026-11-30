import type * as React from 'react';

export interface LoginHelpFormProps {
  /** The app's own "Forgot password" page, if it has one: a same-site path such as '/forgot-password'. Anything
   *  else (another site, '//host', 'javascript:') is dropped. The form offers it first. */
  resetHref?: string;
  /** Where "Back to sign in" goes. Default '/login'. */
  signInHref?: string;
  /** Where the form posts; mount createLoginHelpHandler there. Default '/api/auth/login-help'. */
  endpoint?: string;
}
export declare const LoginHelpForm: React.ComponentType<LoginHelpFormProps>;
export declare const LoginHelpView: React.ComponentType<Record<string, unknown>>;
/** Call from the sign-in page's "Get help" link: hands the typed address and sign-in error code to the form. */
export declare function rememberForHelp(email: string, error?: string | null): void;
/** Returns href if it is a same-site path ('/…', not '//…'), else fallback. */
export declare function sameSitePath(href: unknown, fallback?: string | null): string | null;
export declare const PROBLEMS: ReadonlyArray<{ value: string; label: string }>;
export declare const DETAIL_MAX: number;
export declare const INTRO: string;
export declare const CONFIRMATION: string;
export declare const UNAVAILABLE: string;
export declare const HANDOFF_KEY: string;
