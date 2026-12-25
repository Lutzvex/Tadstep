const DEFAULT_SITE_URL = "https://tadstep.vercel.app";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL
).replace(/\/+$/, "");

export const SITE_NAME = "Tadstep";
export const SITE_TITLE =
  "Tadstep | Camera-off ADHD body doubling & 2-minute focus companion";
export const SITE_DESCRIPTION =
  "Tadstep breaks overwhelming tasks into tiny 2-minute starts and pairs you with a quiet desk companion until you finish. Join Android early access on Google Play.";
