/**
 * REVIEW_UNLOCK_ALL must never reach real users. next.config.ts calls this before every build:
 * the build fails when the switch is on and the build is for main (GitHub Pages) or for a store (iOS/Android).
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export function reviewSwitchOn(source) {
  return /export const REVIEW_UNLOCK_ALL\s*=\s*true\b/.test(source);
}

/** Why this build counts as main or store, or "" when it is a preview/local build. */
export function protectedBuildReason(env, branch) {
  const ref = env.GITHUB_REF_NAME || (env.GITHUB_REF || "").replace(/^refs\/heads\//, "");
  if (ref === "main") return "GitHub ref main";
  if (branch === "main") return "git branch main";
  if (/store/i.test(env.GITHUB_WORKFLOW || "")) return "store workflow";
  if (env.STORE_BUILD === "1" || env.STORE_BUILD === "true") return "STORE_BUILD";
  if (env.NEXT_PUBLIC_UNLOCK_MODE === "xu") return "iPhone store unlock mode";
  if (env.NEXT_PUBLIC_HANZI_GZ === "1") return "native app build";
  if (env.CAPACITOR_BUILD === "1") return "native app build";
  return "";
}

export function reviewGuardError(source, env, branch) {
  if (!reviewSwitchOn(source)) return "";
  const reason = protectedBuildReason(env, branch);
  if (!reason) return "";
  return `REVIEW_UNLOCK_ALL is true in src/lib/review-unlock.ts, but this is a ${reason} build. Set it to false before building for main or a store.`;
}

function currentBranch(root) {
  try {
    return execSync("git rev-parse --abbrev-ref HEAD", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "";
  }
}

export function assertReviewSwitch(root = process.cwd(), env = process.env) {
  const source = readFileSync(join(root, "src/lib/review-unlock.ts"), "utf8");
  const error = reviewGuardError(source, env, currentBranch(root));
  if (error) throw new Error(error);
}
