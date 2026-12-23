"use client";

import { useEffect, useState } from "react";
import { Check, Cloud, Lock, LogOut, Mail, RefreshCw, ShieldAlert, Trash2, X } from "lucide-react";
import { useText } from "@/i18n/locale";
import {
  backupToCloud,
  deleteAccountAndCloudData,
  getAccountStatus,
  linkEmailPassword,
  restoreFromCloud,
  signInEmailPassword,
  signOutEmailAccount,
  type AccountStatus,
} from "@/lib/account-backup";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";

export function AccountBackupCard() {
  const text = useText();
  const [status, setStatus] = useState<AccountStatus>({ ready: false, uid: null, email: null, isAnonymous: true, lastSyncedAt: null });
  const [mode, setMode] = useState<"link" | "signin">("link");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function refresh() {
    setStatus(await getAccountStatus());
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function onLink(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setNote(null);
    const res = await linkEmailPassword(email, password);
    setBusy(false);
    if (res.ok) {
      setEmail("");
      setPassword("");
      setNote({ kind: "ok", text: text("Đã liên kết tài khoản và sao lưu tiến độ lên đám mây.") });
      await refresh();
    } else {
      setNote({ kind: "err", text: text(res.message) });
    }
  }

  async function onSignIn(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setNote(null);
    const res = await signInEmailPassword(email, password);
    setBusy(false);
    if (res.ok) {
      setEmail("");
      setPassword("");
      setNote({
        kind: "ok",
        text: res.restored
          ? text("Đã đăng nhập và khôi phục tiến độ, xu, kim cương và gói học.")
          : text("Đã đăng nhập tài khoản. Chưa có bản sao lưu trước đó."),
      });
      await refresh();
      if (res.restored) {
        window.setTimeout(() => window.location.reload(), 650);
      }
    } else {
      setNote({ kind: "err", text: text(res.message) });
    }
  }

  async function onSyncNow() {
    if (busy) return;
    setBusy(true);
    setNote(null);
    const res = await backupToCloud();
    setBusy(false);
    if (res.ok) {
      setNote({ kind: "ok", text: text("Đã đồng bộ dữ liệu lên đám mây.") });
      await refresh();
    } else {
      setNote({ kind: "err", text: text(res.message) });
    }
  }

  async function onRestoreNow() {
    if (busy) return;
    setBusy(true);
    setNote(null);
    const res = await restoreFromCloud();
    setBusy(false);
    if (res.ok) {
      setNote({
        kind: "ok",
        text: res.found ? text("Đã khôi phục dữ liệu từ đám mây.") : text("Chưa có bản sao lưu nào trên tài khoản này."),
      });
      if (res.found) window.setTimeout(() => window.location.reload(), 650);
    } else {
      setNote({ kind: "err", text: text(res.message) });
    }
  }

  async function onSignOut() {
    if (busy) return;
    setBusy(true);
    setNote(null);
    const res = await signOutEmailAccount();
    setBusy(false);
    if (res.ok) {
      setNote({ kind: "ok", text: text("Đã đăng xuất khỏi tài khoản email.") });
      await refresh();
    } else {
      setNote({ kind: "err", text: text(res.message) });
    }
  }

  async function onDeleteAccount() {
    if (busy) return;
    setBusy(true);
    setNote(null);
    const res = await deleteAccountAndCloudData();
    setBusy(false);
    setConfirmDelete(false);
    if (res.ok) {
      setNote({ kind: "ok", text: text("Đã xóa tài khoản và dữ liệu sao lưu trên đám mây.") });
      await refresh();
    } else {
      setNote({ kind: "err", text: text(res.message) });
    }
  }

  const linked = !status.isAnonymous && Boolean(status.email);
  const syncLabel = status.lastSyncedAt
    ? new Date(status.lastSyncedAt).toLocaleString()
    : text("Chưa đồng bộ");

  const noteLine = note ? (
    <p className={`mt-2.5 px-1 text-xs font-bold ${note.kind === "ok" ? "text-jade" : "text-cinnabar"}`} role="status">
      {note.text}
    </p>
  ) : null;

  const deleteDialog = (
    <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
      <DialogContent>
        <DialogTitle className="flex items-center gap-2 text-[#dc2626]">
          <ShieldAlert className="h-5 w-5" aria-hidden />
          {text("Xóa tài khoản?")}
        </DialogTitle>
        <DialogDescription>
          {text("Tài khoản email và toàn bộ bản sao lưu trên đám mây sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác.")}
        </DialogDescription>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setConfirmDelete(false)} disabled={busy}>{text("Hủy")}</Button>
          <Button className="bg-[#dc2626] text-white hover:bg-[#b91c1c]" onClick={() => void onDeleteAccount()} disabled={busy}>
            {busy ? text("Đang xóa...") : text("Xóa vĩnh viễn")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  if (linked) {
    return (
      <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm" data-account-backup data-account-linked>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">{text("Tài khoản & Sao lưu")}</h2>
          <span className="rounded-full bg-[#e6f7ee] px-2.5 py-0.5 text-[11px] font-extrabold text-[#16874a]">
            {text("Đã sao lưu")}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-[#ccebd9] bg-[#f2fbf6] px-3.5 py-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#22a55b] text-white" aria-hidden>
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-ink" data-no-translate title={status.email ?? ""}>
              {status.email}
            </p>
            <p className="text-[11px] font-bold text-[#1d7a47]">{text("Đã sao lưu · Đã liên kết")}</p>
          </div>
        </div>
        <p className="mt-2.5 flex items-center gap-1.5 px-1 text-[11px] font-bold text-soft">
          <Cloud className="h-3.5 w-3.5 text-jade" aria-hidden />
          <span>{text("Đồng bộ gần nhất: {time}", { time: syncLabel })}</span>
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void onSyncNow()}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-full bg-cinnabar px-2.5 text-xs font-extrabold text-white shadow-xs disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden />
            <span>{text("Đồng bộ")}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onRestoreNow()}
            className="inline-flex h-10 items-center justify-center rounded-full border border-[#e6dcd0] bg-white px-2.5 text-xs font-extrabold text-ink disabled:opacity-60"
          >
            {text("Khôi phục")}
          </button>
          <button
            type="button"
            data-account-signout
            disabled={busy}
            onClick={() => void onSignOut()}
            className="inline-flex h-10 items-center justify-center gap-1 rounded-full border border-[#f5c2b8] bg-[#fff5f2] px-2.5 text-xs font-extrabold text-cinnabar disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden />
            <span>{text("Đăng xuất")}</span>
          </button>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirmDelete(true)}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-1 text-[11px] font-bold text-[#dc2626]/80 hover:text-[#dc2626]"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          <span>{text("Xóa tài khoản")}</span>
        </button>
        {noteLine}
        {deleteDialog}
      </section>
    );
  }

  return (
    <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm" data-account-backup>
      <h2 className="text-lg font-extrabold">{text("Tài khoản & Sao lưu")}</h2>
      <p className="mt-0.5 text-xs font-bold leading-5 text-soft">{text("Liên kết email để lưu tiến độ & gói học")}</p>

      {/* Direct 2-tab switcher: Đăng ký / Liên kết | Đăng nhập */}
      <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-[#f4efe7] p-1" role="tablist" data-account-tabs>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "link"}
          data-account-tab="link"
          onClick={() => { setMode("link"); setNote(null); }}
          className={`h-10 rounded-full px-2 text-xs font-extrabold transition-colors ${mode === "link" ? "bg-cinnabar text-white shadow-xs" : "text-ink"}`}
        >
          {text("Đăng ký / Liên kết")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          data-account-tab="signin"
          onClick={() => { setMode("signin"); setNote(null); }}
          className={`h-10 rounded-full px-2 text-xs font-extrabold transition-colors ${mode === "signin" ? "bg-cinnabar text-white shadow-xs" : "text-ink"}`}
        >
          {text("Đăng nhập")}
        </button>
      </div>

      <form onSubmit={(e) => void (mode === "link" ? onLink(e) : onSignIn(e))} className="mt-3 space-y-2.5 rounded-2xl bg-[#fff8f3] p-3">
        <p className="text-xs font-extrabold text-ink">
          {mode === "link" ? text("Liên kết Email & Mật khẩu để sao lưu") : text("Đăng nhập để khôi phục trên máy này")}
        </p>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-soft" aria-hidden />
          <input
            type="email"
            required
            autoComplete="email"
            placeholder={text("Email của bạn")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-white pr-3 pl-9 text-sm"
          />
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-soft" aria-hidden />
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "link" ? "new-password" : "current-password"}
            placeholder={text("Mật khẩu (tối thiểu 6 ký tự)")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-white pr-3 pl-9 text-sm"
          />
        </div>
        <Button type="submit" className="h-11 w-full rounded-full text-sm font-extrabold" disabled={busy}>
          {busy ? text("Đang xử lý...") : mode === "link" ? text("Đăng ký & Liên kết") : text("Đăng nhập & Khôi phục")}
        </Button>
      </form>
      {noteLine}
      {deleteDialog}
    </section>
  );
}

/** Gentle, dismissible prompt offered right after a purchase so the learner can link Email + Password. Never blocks purchasing! */
export function PostPurchaseBackupPrompt({ open, onClose }: { open: boolean; onClose: () => void }) {
  const text = useText();
  const [alreadyLinked, setAlreadyLinked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    void getAccountStatus().then((st) => {
      if (!st.isAnonymous && st.email) {
        setAlreadyLinked(true);
        onClose();
      } else {
        setAlreadyLinked(false);
      }
    });
  }, [open, onClose]);

  if (!open || alreadyLinked) return null;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setNote(null);
    const res = await linkEmailPassword(email, password);
    setBusy(false);
    if (res.ok) {
      setNote({ kind: "ok", text: text("Đã sao lưu thành công! Gói mua và tiến độ của bạn đã an toàn.") });
      window.setTimeout(() => onClose(), 1100);
    } else {
      setNote({ kind: "err", text: text(res.message) });
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 px-4 pb-[max(1.2rem,env(safe-area-inset-bottom))]" role="dialog" aria-modal="true" aria-label={text("Sao lưu gói vừa mua")}>
      <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Cloud className="h-5 w-5 text-cinnabar" aria-hidden />
            <span>{text("Sao lưu để không mất gói mua")}</span>
          </h2>
          <button type="button" onClick={onClose} aria-label={text("Đóng")} className="grid h-8 w-8 place-items-center rounded-full bg-[#f4f1ea] text-soft">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-sm leading-6 text-soft">
          {text("Liên kết Email & Mật khẩu để lưu gói vừa mua, xu, kim cương và tiến độ học — đổi điện thoại vẫn khôi phục được ngay.")}
        </p>
        <form onSubmit={(e) => void onSubmit(e)} className="mt-3 space-y-2.5">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder={text("Email của bạn")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-[#fffbf5] px-3 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            placeholder={text("Mật khẩu (tối thiểu 6 ký tự)")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 w-full rounded-xl border border-line bg-[#fffbf5] px-3 text-sm"
          />
          {note ? (
            <p className={`text-xs font-bold ${note.kind === "ok" ? "text-jade" : "text-cinnabar"}`} role="status">
              {note.text}
            </p>
          ) : null}
          <Button type="submit" className="h-11 w-full rounded-full" disabled={busy}>
            {busy ? text("Đang lưu...") : text("Liên kết & Sao lưu ngay")}
          </Button>
          <button type="button" onClick={onClose} className="h-10 w-full text-sm font-extrabold text-soft">
            {text("Để sau")}
          </button>
        </form>
      </div>
    </div>
  );
}
