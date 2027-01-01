import { AppError } from "./errors.ts";

export interface AntiSpamInput {
  honeypot?: string;
  captchaToken?: string;
  clientIp?: string;
  turnstileSecretKey?: string | null;
  fetcher?: (input: string, init?: RequestInit) => Promise<Response>;
}

/**
 * Verifies honeypot field unconditionally and validates Cloudflare Turnstile
 * tokens server-side whenever `TURNSTILE_SECRET_KEY` is configured.
 */
export async function verifyAntiSpam(input: AntiSpamInput): Promise<void> {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new AppError("SPAM_CHECK_FAILED", 400, "Submission could not be verified.");
  }

  const secret = input.turnstileSecretKey?.trim();
  if (!secret) return;

  const token = input.captchaToken?.trim();
  if (!token) {
    throw new AppError(
      "SPAM_CHECK_FAILED",
      400,
      "Please complete the verification check and try again.",
    );
  }

  const fetcher = input.fetcher ?? fetch;
  const body = new URLSearchParams({ secret, response: token });
  if (input.clientIp && input.clientIp !== "unknown") {
    body.set("remoteip", input.clientIp);
  }

  let res: Response;
  try {
    res = await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  } catch {
    throw new AppError(
      "UPSTREAM_UNAVAILABLE",
      503,
      "Verification service is temporarily unavailable.",
    );
  }

  if (!res.ok) {
    throw new AppError(
      "UPSTREAM_UNAVAILABLE",
      503,
      "Verification service is temporarily unavailable.",
    );
  }

  const data = (await res.json()) as { success?: boolean };
  if (!data.success) {
    throw new AppError("SPAM_CHECK_FAILED", 400, "Verification check failed. Please try again.");
  }
}
