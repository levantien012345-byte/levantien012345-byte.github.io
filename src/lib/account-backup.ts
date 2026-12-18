"use client";

import { firebaseAuthAndDb, resetFirebaseSession } from "./live/client";
import { LIVE_ROOMS_READY } from "./live/config";

const PROGRESS_KEY = "tieulong.progress.v1";
const ENTITLEMENT_KEY = "tieulong.entitlement.v1";
const DIAMONDS_KEY = "tieulong.diamonds.v1";
const SPEND_KEY = "tieulong.diamond-spend-vnd.v1";
const PRIVACY_KEY = "tieulong.profile-privacy.v1";
const PROFILE_KEY = "tieulong.profile.v1";
const LAST_SYNC_KEY = "tieulong.backup-last.v1";

export type AccountStatus = {
  ready: boolean;
  uid: string | null;
  email: string | null;
  isAnonymous: boolean;
  lastSyncedAt: number | null;
};

export type CloudBackupSnapshot = {
  v: 1;
  updatedAt: number;
  progressJson: string;
  entitlementJson: string;
  diamonds: number;
  spendVnd: number;
  privacyJson: string;
  profileJson: string;
};

function readLastSync(): number | null {
  if (typeof localStorage === "undefined") return null;
  const n = Number(localStorage.getItem(LAST_SYNC_KEY));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function writeLastSync(ts: number) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(LAST_SYNC_KEY, String(ts));
  } catch {
    // ignore storage errors
  }
}

export function collectLocalSnapshot(): CloudBackupSnapshot {
  const safeGet = (key: string) => {
    try {
      return localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  };
  const diamonds = Math.max(0, Math.floor(Number(safeGet(DIAMONDS_KEY)) || 0));
  const spendVnd = Math.max(0, Math.floor(Number(safeGet(SPEND_KEY)) || 0));
  return {
    v: 1,
    updatedAt: Date.now(),
    progressJson: safeGet(PROGRESS_KEY),
    entitlementJson: safeGet(ENTITLEMENT_KEY),
    diamonds,
    spendVnd,
    privacyJson: safeGet(PRIVACY_KEY),
    profileJson: safeGet(PROFILE_KEY),
  };
}

export function applyCloudSnapshot(snapshot: Partial<CloudBackupSnapshot>) {
  if (typeof localStorage === "undefined") return;
  try {
    if (typeof snapshot.progressJson === "string" && snapshot.progressJson.length > 0) {
      localStorage.setItem(PROGRESS_KEY, snapshot.progressJson);
    }
    if (typeof snapshot.entitlementJson === "string" && snapshot.entitlementJson.length > 0) {
      localStorage.setItem(ENTITLEMENT_KEY, snapshot.entitlementJson);
    }
    if (typeof snapshot.diamonds === "number" && Number.isFinite(snapshot.diamonds)) {
      localStorage.setItem(DIAMONDS_KEY, String(Math.max(0, Math.floor(snapshot.diamonds))));
    }
    if (typeof snapshot.spendVnd === "number" && Number.isFinite(snapshot.spendVnd)) {
      localStorage.setItem(SPEND_KEY, String(Math.max(0, Math.floor(snapshot.spendVnd))));
    }
    if (typeof snapshot.privacyJson === "string" && snapshot.privacyJson.length > 0) {
      localStorage.setItem(PRIVACY_KEY, snapshot.privacyJson);
    }
    if (typeof snapshot.profileJson === "string" && snapshot.profileJson.length > 0) {
      localStorage.setItem(PROFILE_KEY, snapshot.profileJson);
    }
    window.dispatchEvent(new Event("tieulong-diamonds"));
    window.dispatchEvent(new Event("tieulong-profile-privacy"));
    window.dispatchEvent(new Event("tieulong-profile"));
    window.dispatchEvent(new Event("storage"));
  } catch {
    // ignore storage errors
  }
}

export function friendlyAuthError(error: unknown): string {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code?: unknown }).code) : "";
  if (code.includes("email-already-in-use") || code.includes("credential-already-in-use")) {
    return "Email này đã được liên kết với một tài khoản khác. Hãy dùng mục Đăng nhập thiết bị khác.";
  }
  if (code.includes("invalid-email")) return "Email không đúng định dạng.";
  if (code.includes("weak-password")) return "Mật khẩu cần ít nhất 6 ký tự.";
  if (code.includes("wrong-password") || code.includes("invalid-credential") || code.includes("user-not-found")) {
    return "Email hoặc mật khẩu chưa đúng.";
  }
  if (code.includes("too-many-requests")) return "Bạn thử quá nhiều lần. Đợi một lát rồi thử lại nhé.";
  if (code.includes("requires-recent-login")) {
    return "Để xóa tài khoản an toàn, hãy đăng nhập lại bằng email và mật khẩu trước rồi bấm Xóa tài khoản.";
  }
  if (code.includes("operation-not-allowed")) {
    return "Tính năng đăng nhập Email chưa được bật trên máy chủ Firebase. Vui lòng thử lại sau.";
  }
  return "Chưa thực hiện được. Kiểm tra mạng rồi thử lại nhé.";
}

export async function getAccountStatus(): Promise<AccountStatus> {
  if (!LIVE_ROOMS_READY) {
    return { ready: false, uid: null, email: null, isAnonymous: true, lastSyncedAt: readLastSync() };
  }
  try {
    const { auth } = await firebaseAuthAndDb();
    const user = auth.currentUser;
    return {
      ready: true,
      uid: user?.uid ?? null,
      email: user?.email ?? null,
      isAnonymous: !user || user.isAnonymous || !user.email,
      lastSyncedAt: readLastSync(),
    };
  } catch {
    return { ready: false, uid: null, email: null, isAnonymous: true, lastSyncedAt: readLastSync() };
  }
}

export async function backupToCloud(): Promise<{ ok: true; updatedAt: number } | { ok: false; message: string }> {
  if (!LIVE_ROOMS_READY) return { ok: false, message: "Máy chủ sao lưu chưa sẵn sàng." };
  try {
    const [{ db, uid }, { ref, set }] = await Promise.all([firebaseAuthAndDb(), import("firebase/database")]);
    const snapshot = collectLocalSnapshot();
    await set(ref(db, `users/${uid}/backup`), snapshot);
    writeLastSync(snapshot.updatedAt);
    return { ok: true, updatedAt: snapshot.updatedAt };
  } catch (error) {
    return { ok: false, message: friendlyAuthError(error) };
  }
}

export async function restoreFromCloud(): Promise<{ ok: true; found: boolean } | { ok: false; message: string }> {
  if (!LIVE_ROOMS_READY) return { ok: false, message: "Máy chủ sao lưu chưa sẵn sàng." };
  try {
    const [{ db, uid }, { get, ref }] = await Promise.all([firebaseAuthAndDb(), import("firebase/database")]);
    const snap = await get(ref(db, `users/${uid}/backup`));
    if (!snap.exists()) return { ok: true, found: false };
    const data = snap.val() as Partial<CloudBackupSnapshot>;
    applyCloudSnapshot(data);
    if (typeof data.updatedAt === "number") writeLastSync(data.updatedAt);
    return { ok: true, found: true };
  } catch (error) {
    return { ok: false, message: friendlyAuthError(error) };
  }
}

/** Fire-and-forget auto-sync (called after purchases so progress & entitlements stay safely backed up). */
export function autoSyncCloud() {
  if (!LIVE_ROOMS_READY || typeof window === "undefined") return;
  void backupToCloud().catch(() => undefined);
}

export async function linkEmailPassword(emailRaw: string, password: string): Promise<{ ok: true; email: string } | { ok: false; message: string }> {
  const email = emailRaw.trim();
  if (!email || !email.includes("@")) return { ok: false, message: "Email không đúng định dạng." };
  if (password.length < 6) return { ok: false, message: "Mật khẩu cần ít nhất 6 ký tự." };
  try {
    const [{ auth }, authMod] = await Promise.all([firebaseAuthAndDb(), import("firebase/auth")]);
    const user = auth.currentUser;
    if (!user) return { ok: false, message: "Chưa kết nối được phiên đăng nhập." };
    const cred = authMod.EmailAuthProvider.credential(email, password);
    await authMod.linkWithCredential(user, cred);
    await backupToCloud();
    return { ok: true, email };
  } catch (error) {
    return { ok: false, message: friendlyAuthError(error) };
  }
}

export async function signInEmailPassword(emailRaw: string, password: string): Promise<{ ok: true; restored: boolean } | { ok: false; message: string }> {
  const email = emailRaw.trim();
  if (!email || !email.includes("@")) return { ok: false, message: "Email không đúng định dạng." };
  if (!password) return { ok: false, message: "Hãy nhập mật khẩu." };
  try {
    const [{ auth }, authMod] = await Promise.all([firebaseAuthAndDb(), import("firebase/auth")]);
    await authMod.signInWithEmailAndPassword(auth, email, password);
    resetFirebaseSession();
    const restored = await restoreFromCloud();
    return { ok: true, restored: restored.ok && restored.found };
  } catch (error) {
    return { ok: false, message: friendlyAuthError(error) };
  }
}

export async function signOutEmailAccount(): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const [{ auth }, authMod] = await Promise.all([firebaseAuthAndDb(), import("firebase/auth")]);
    await authMod.signOut(auth);
    resetFirebaseSession();
    await authMod.signInAnonymously(auth).catch(() => undefined);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: friendlyAuthError(error) };
  }
}

export async function deleteAccountAndCloudData(): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const [{ auth, db, uid }, authMod, dbMod] = await Promise.all([
      firebaseAuthAndDb(),
      import("firebase/auth"),
      import("firebase/database"),
    ]);
    const user = auth.currentUser;
    if (!user) return { ok: false, message: "Không tìm thấy tài khoản hiện tại." };
    // Delete cloud backup record first while still authenticated
    await dbMod.remove(dbMod.ref(db, `users/${uid}/backup`)).catch(() => undefined);
    await authMod.deleteUser(user);
    resetFirebaseSession();
    await authMod.signInAnonymously(auth).catch(() => undefined);
    return { ok: true };
  } catch (error) {
    return { ok: false, message: friendlyAuthError(error) };
  }
}
