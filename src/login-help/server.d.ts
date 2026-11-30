export interface LoginHelpParams {
  p_portal: string; p_email: string; p_problem: string; p_detail: string | null;
  p_signin_error: string | null; p_user_agent: string | null; p_requester_key: string;
}
export interface LoginHelpHandlerOptions {
  /** The app's key in fn_login_help_submit, e.g. 'hr'. */
  portal: string;
  /** A server secret (at least 16 characters), or a function returning one. Used only to HMAC the caller's IP. */
  secret: string | (() => string | undefined);
  /** Calls public.fn_login_help_submit with the service key and resolves to its jsonb answer, or null. */
  submit: (params: LoginHelpParams) => Promise<{ ok?: boolean; error?: string } | null>;
}
export declare function createLoginHelpHandler(options: LoginHelpHandlerOptions): (req: Request) => Promise<Response>;
export declare function clientIp(headers: Headers): string;
export declare function requesterKey(ip: string, secret: string): string;
