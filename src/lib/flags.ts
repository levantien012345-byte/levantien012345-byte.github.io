/**
 * Prototype switch. Language picker and the study-reminder prompt stay in the app.
 * Set NEXT_PUBLIC_SKIP_ONBOARDING=false on the final build to show them again.
 */
export const SKIP_ONBOARDING = process.env.NEXT_PUBLIC_SKIP_ONBOARDING !== "false";
