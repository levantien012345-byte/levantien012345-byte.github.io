export function reviewSwitchOn(source: string): boolean;
export function protectedBuildReason(env: Record<string, string | undefined>, branch: string): string;
export function reviewGuardError(source: string, env: Record<string, string | undefined>, branch: string): string;
export function assertReviewSwitch(root?: string, env?: Record<string, string | undefined>): void;
