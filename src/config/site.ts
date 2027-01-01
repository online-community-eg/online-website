/**
 * Environment-specific public configuration. Components read from here instead of
 * hard-coding providers, contact channels or limits.
 * Never store secrets in `NEXT_PUBLIC_*` variables.
 */
function optionalUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

export type SocialChannel = "linkedin" | "github" | "facebook";

export const siteConfig = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "/api",
  contactEmail: "online.community.eg@gmail.com",
  /**
   * Official community profiles, overridable via NEXT_PUBLIC_SOCIAL_* variables.
   */
  social: {
    linkedin:
      optionalUrl(process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN_URL) ??
      "https://www.linkedin.com/company/online-community-eg",
    github:
      optionalUrl(process.env.NEXT_PUBLIC_SOCIAL_GITHUB_URL) ??
      "https://github.com/online-community-eg",
    facebook:
      optionalUrl(process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL) ??
      "https://www.facebook.com/OnlineFCAIH",
  } satisfies Record<SocialChannel, string | null>,
  upload: { maxBytes: 5 * 1024 * 1024 },
  courseSelection: { min: 1, max: 2 },
  newsPageSize: 12,
} as const;

export const socialOrder: SocialChannel[] = ["linkedin", "github", "facebook"];
export const socialNames: Record<SocialChannel, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  facebook: "Facebook",
};
