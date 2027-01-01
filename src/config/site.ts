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

export type SocialChannel = "linkedin" | "discord" | "github" | "facebook";

export const siteConfig = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "/api",
  contactEmail: "online.community.eg@gmail.com",
  /**
   * Editable placeholders: set each value to the official HTTPS profile URL
   * (directly here or through the matching NEXT_PUBLIC_SOCIAL_* variable).
   */
  social: {
    linkedin: optionalUrl(process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN_URL),
    discord: optionalUrl(process.env.NEXT_PUBLIC_SOCIAL_DISCORD_URL),
    github: optionalUrl(process.env.NEXT_PUBLIC_SOCIAL_GITHUB_URL),
    facebook: optionalUrl(process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL),
  } satisfies Record<SocialChannel, string | null>,
  upload: { maxBytes: 5 * 1024 * 1024 },
  courseSelection: { min: 1, max: 2 },
  newsPageSize: 12,
} as const;

export const socialOrder: SocialChannel[] = ["linkedin", "discord", "github", "facebook"];
export const socialNames: Record<SocialChannel, string> = {
  linkedin: "LinkedIn",
  discord: "Discord",
  github: "GitHub",
  facebook: "Facebook",
};
