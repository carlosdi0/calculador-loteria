import type { CloudAuth } from "./client";

/** Error shape returned (or carried by a thrown AuthApiError) by the auth client. */
export interface AuthFailure {
  message?: string;
  code?: string;
  status?: number;
}

type AuthReply = Promise<{ data: unknown; error: AuthFailure | null }>;

/**
 * Email OTP methods. They exist at runtime but the published typings of the
 * client do not expose the plugin, so they are declared here.
 */
export interface EmailOtpApi {
  emailOtp: {
    sendVerificationOtp(args: { email: string; type: "sign-in" }): AuthReply;
  };
  signIn: {
    emailOtp(args: { email: string; otp: string }): AuthReply;
  };
}

export function emailOtpApi(auth: CloudAuth): EmailOtpApi {
  return auth as unknown as EmailOtpApi;
}
