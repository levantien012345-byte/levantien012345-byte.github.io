"use client";

import { Check, Flame, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  nodesInLevel,
  topicProgress,
  visualState,
  type MapNode,
  type NodeVisual,
} from "@/lib/course";
import { useLocale, useText } from "@/i18n/locale";
import { displayLevelWords } from "@/lib/level-words";
import { DAILY_GOAL_MINUTES, studyMinutesToday, wordsLearnedInLevel } from "@/lib/learn";
import { Mascot } from "./mascot";
import { lessonBest } from "@/lib/lesson-points";
import { useLearning } from "./providers";
import { XU_UNLOCK } from "@/lib/unlock";
import { lessonHasContent, reviewOpenCount } from "@/lib/review-unlock";
import { courseOrder, FREE_COURSE_TOPICS, isNextLevel, isNextTopic, levelCost, levelOpen, topicAccess } from "@/lib/unlock-xu";

const SALE_KEY = "tieulong.saleEnds";
/** This release ships levels 1–7. */
const RELEASE_LEVELS = 7;

export function HomeScreen() {
  const text = useText();
  const locale = useLocale();
  const { progress, premium, today, level, dismissWelcome } = useLearning();
  const [mapLevel, setMapLevel] = useState(1);
  const nodes = useMemo(() => nodesInLevel(mapLevel), [mapLevel]);
  const minutes = Math.min(DAILY_GOAL_MINUTES, studyMinutesToday(progress, today));
  const [notice, setNotice] = useState("");
  const sale = useSaleClock(!premium && !XU_UNLOCK);
  const placed = useMemo(() => placeNodes(nodes), [nodes]);
  const height = (placed.at(-1)?.y ?? 200) + 230;

  useEffect(() => {
    document.getElementById("node-current")?.scrollIntoView({ block: "center" });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "ArrowRight") setMapLevel((levelNo) => (levelNo % RELEASE_LEVELS) + 1);
      if (event.key === "ArrowLeft") setMapLevel((levelNo) => ((levelNo + RELEASE_LEVELS - 2) % RELEASE_LEVELS) + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative" style={{ background: "linear-gradient(180deg, #c9eef2 0%, #e7f7ef 28%, #fff6ea 58%, #fff3e4 100%)" }}>
      <LanternGarden />
      <header className="pointer-events-none sticky top-0 z-20 flex items-start justify-between px-3 pt-[max(0.55rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white text-sm font-extrabold text-cinnabar shadow-md ring-4 ring-white/70" onClick={() => setMapLevel((levelNo) => (levelNo % RELEASE_LEVELS) + 1)} aria-label={text("Đổi cấp")}>
            L{mapLevel}
          </button>
          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-ink shadow-md">
            {text("L{level} · {learned}/{total} từ", { level: mapLevel, learned: wordsLearnedInLevel(progress, mapLevel), total: displayLevelWords(mapLevel, locale) })}
          </span>
        </div>
        <Link href="/toi/" className="pointer-events-auto grid h-11 w-11 place-items-center content-center rounded-full bg-[#f6c453] text-ink shadow-md ring-4 ring-[#ffe7a3]" title={text(level.name)} aria-label={text("Cấp {n} · {name}", { n: level.level, name: text(level.name) })} data-xp-rank>
          <span className="text-[9px] leading-none font-extrabold">{text("Cấp")}</span>
          <span className="text-sm leading-none font-extrabold">{level.level}</span>
        </Link>
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <Link href="/toi/" className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 shadow-md" aria-label={text("Bạn có {n} xu", { n: Math.floor(progress.xu) })} data-xu-pill>
            <span aria-hidden>🪙</span>
            <span className="text-sm font-extrabold whitespace-nowrap">{text("{n} xu", { n: Math.floor(progress.xu) })}</span>
          </Link>
          <div className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 shadow-md">
            <Flame className="h-4 w-4 text-cinnabar" />
            <span className="text-sm font-extrabold">{Math.min(progress.streak, 5)}/5</span>
          </div>
        </div>
      </header>

      {!progress.welcomed ? (
        <button type="button" className="relative z-10 mx-4 mt-3 block rounded-2xl bg-white/90 px-3 py-2 text-left text-sm shadow-sm" onClick={dismissWelcome}>
          <b>{text("Tiểu Long:")}</b> {text(XU_UNLOCK ? "Đi theo lối đèn lồng. Đọc đúng hết các câu của một bài để qua bài, rồi đổi xu mở bài sau." : "Đi theo lối đèn lồng. Làm xong một bài thì bài sau mở.")}
        </button>
      ) : null}

      <div className="lesson-map relative z-10 mx-auto w-[360px] max-w-full pb-28" style={{ height }}>
        <svg className="absolute inset-x-0 top-0 w-full" style={{ height }} viewBox={`0 0 360 ${height}`} fill="none" aria-hidden>
          <path d={pathThrough(placed)} stroke="#f6d7b0" strokeWidth="14" strokeLinecap="round" />
          <path d={pathThrough(placed)} stroke="#fffaf3" strokeWidth="6" strokeDasharray="2 12" strokeLinecap="round" />
        </svg>
        {nodes.every((node) => visualState(node, nodes, progress, premium) === "done") ? (
          <div className="absolute left-1/2 -translate-x-1/2 text-center" style={{ top: (placed.at(-1)?.y ?? 0) + 90 }}>
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gold text-4xl shadow-lg">🏆</div>
            <p className="mt-2 font-extrabold">{text("Cúp cấp {level}", { level: mapLevel })}</p>
          </div>
        ) : (
          <div className="absolute left-1/2 -translate-x-1/2 text-center opacity-70" style={{ top: (placed.at(-1)?.y ?? 0) + 90 }}>
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-3xl">🏆</div>
            <p className="mt-1 text-xs font-extrabold">{text("Hết bài sẽ nhận cúp")}</p>
          </div>
        )}
        {placed.map((spot) => (
          <MapNodeView
            key={spot.node.topic.slug}
            spot={spot}
            state={visualState(spot.node, nodes, progress, premium)}
            ratio={topicProgress(progress, spot.node.topic)}
            onLocked={() => setNotice(text("Học xong bài trước để mở"))}
          />
        ))}
      </div>

      <aside className="frame-side flex flex-col items-end gap-2.5">
        {premium || XU_UNLOCK ? null : (
          <Link href="/mua-goi/" className="grid w-16 justify-items-center text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-cinnabar shadow-lg ring-2 ring-white">
              <Mascot className="h-12 w-12" />
            </span>
            <span className="mt-1 rounded-full bg-[#2a1b14] px-1.5 py-0.5 text-[10px] font-extrabold text-gold">{sale}</span>
            <span className="text-[10px] font-extrabold text-ink">{text("Mua gói")}</span>
          </Link>
        )}
        <SideLink href="/nhiem-vu/" label={text("Nhiệm vụ")} emoji="📜" />
        <SideLink href="/on-tap/" label={text("Ôn tập")} emoji="🔁" />
      </aside>

      {notice ? (
        <button type="button" className="fixed bottom-36 left-1/2 z-30 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white" onClick={() => setNotice("")}>
          {notice}
        </button>
      ) : null}

      <div className="frame-goal flex items-center gap-2 rounded-full bg-white/95 px-3 py-2 shadow-lg">
        <span className="text-lg" aria-hidden>⏱️</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold">{text("{done}/{goal} phút", { done: minutes, goal: 30 })}</p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#f3e0d0]">
            <div className="h-full rounded-full bg-gold" style={{ width: `${(minutes / DAILY_GOAL_MINUTES) * 100}%` }} />
          </div>
        </div>
        <Link href="/on-tap/" className="inline-flex h-10 items-center gap-1 rounded-full bg-[#fff1cc] px-3 text-sm font-extrabold text-ink">
          <span aria-hidden>⭐</span> {text("Ôn tập")}
        </Link>
      </div>
    </div>
  );
}

function SideLink({ href, label, emoji }: { href: string; label: string; emoji: string }) {
  return (
    <Link href={href} className="grid w-16 justify-items-center text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-xl shadow-md">{emoji}</span>
      <span className="mt-0.5 text-[10px] font-extrabold text-ink">{label}</span>
    </Link>
  );
}

function MapNodeView({
  spot,
  state,
  ratio,
  onLocked,
}: {
  spot: Placed;
  state: NodeVisual;
  ratio: number;
  onLocked: () => void;
}) {
  const text = useText();
  const { progress } = useLearning();
  const { node } = spot;
  const title = text(node.topic.titles ?? node.topic.title);
  const xuHref = XU_UNLOCK && !levelOpen(progress, node.level) ? `/mo-cap/?cap=${node.level}` : `/mo-cap/?bai=${node.topic.slug}`;
  const href = state === "premium" ? "/mua-goi/?gate=1" : state === "xu" ? (XU_UNLOCK ? xuHref : "/mo-cap/") : `/bai/?id=${node.topic.slug}`;
  // Xu price shown only on the single next thing to open (iPhone build): the next topic, or the first node of the next level.
  // Everything further ahead shows a plain lock with no number.
  const price = !XU_UNLOCK || (state !== "xu" && state !== "locked")
    ? 0
    : !levelOpen(progress, node.level)
      ? (state === "xu" && isNextLevel(progress, node.level) ? levelCost(node.level) : 0)
      : isNextTopic(progress, node.topic.slug)
        ? (() => { const access = topicAccess(progress, node.topic.slug); return access.state === "need-xu" || access.state === "need-previous" ? access.cost : 0; })()
        : 0;
  const label = price ? `${text(node.code)} ${title} · ${text("{n} xu", { n: price })}` : `${text(node.code)} ${title}`;
  // v2 section 5: a lesson without content is "Coming soon" and cannot be opened.
  const soon = !lessonHasContent(node.topic.slug);
  const face = state === "done" ? "bg-white ring-jade" : state === "current" ? "bg-white" : state === "premium" || state === "xu" ? "bg-white ring-[#e7c56a]" : "bg-[#efe4d6] text-soft";
  const body = (
    <>
      {state === "current" ? <ProgressRing ratio={ratio} /> : null}
      <span className={`relative grid h-[72px] w-[72px] place-items-center rounded-full text-3xl shadow-md ring-4 ${face}`}>
        {state === "premium" || state === "locked" || state === "xu" ? <Lock className="h-7 w-7" /> : <span aria-hidden>{node.icon}</span>}
        {state === "done" ? (
          <span className="absolute -right-1 -bottom-1 grid h-6 w-6 place-items-center rounded-full bg-jade text-white">
            <Check className="h-3.5 w-3.5" />
          </span>
        ) : null}
        {price ? <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#f6c453] px-1.5 py-0.5 text-[11px] leading-none font-extrabold whitespace-nowrap text-ink shadow-sm" data-xu-cost>🪙 {price}</span> : null}
        {lessonBest(node.topic.slug) > 0 ? <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-[#c98412] px-1.5 text-[10px] font-extrabold text-white">{lessonBest(node.topic.slug)}</span> : null}
      </span>
    </>
  );

  return (
    <div id={state === "current" ? "node-current" : undefined} className="absolute" style={{ left: spot.x - 36, top: spot.y - 36 }}>
      {spot.header ? (
        <p className="absolute -top-8 left-1/2 w-40 -translate-x-1/2 text-center text-xs font-extrabold tracking-wide text-[#7a5b3a]">
          L{node.level} · {text(node.levelTitle)}
        </p>
      ) : null}
      {soon ? (
        <div className="relative grid place-items-center opacity-60" role="img" aria-disabled="true" aria-label={`${label} · ${text("Sắp có")}`} data-coming-soon>
          <span className="relative grid h-[72px] w-[72px] place-items-center rounded-full bg-[#efe4d6] text-3xl text-soft shadow-md ring-4">⏳</span>
        </div>
      ) : state === "locked" ? (
        <button type="button" className="relative grid place-items-center" onClick={onLocked} aria-label={label}>
          {body}
        </button>
      ) : (
        <Link href={href} className="relative grid place-items-center" aria-label={label}>
          {body}
        </Link>
      )}
      <p className={`absolute top-4 w-36 rounded-2xl bg-white/85 px-2 py-1 text-sm leading-5 font-extrabold text-ink shadow-sm ${spot.labelSide === "right" ? "left-[84px] text-left" : "right-[84px] text-right"}`}>
        <span className="text-cinnabar">{text(node.code)}</span> {title}
        {soon ? <span className="block text-xs font-extrabold text-soft">{text("Sắp có")}</span> : null}
        {!soon && price ? <span className="block text-xs font-extrabold text-[#c98412]">{text("Mở bằng {n} xu", { n: price })}</span> : null}
        {XU_UNLOCK && state === "premium" && courseOrder(node.topic.slug) === Math.max(FREE_COURSE_TOPICS, reviewOpenCount()) ? <span className="block text-xs font-extrabold text-[#c98412]">👑 {text("Mở bằng gói học")}</span> : null}
      </p>
    </div>
  );
}

function ProgressRing({ ratio }: { ratio: number }) {
  const radius = 40;
  const turn = 2 * Math.PI * radius;
  return (
    <svg className="absolute h-[84px] w-[84px]" viewBox="0 0 84 84" aria-hidden>
      <circle cx="42" cy="42" r={radius} fill="none" stroke="#f3e0d0" strokeWidth="4" />
      <circle
        cx="42"
        cy="42"
        r={radius}
        fill="none"
        stroke="#e23d2b"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={`${Math.max(0.08, ratio) * turn} ${turn}`}
        transform="rotate(-90 42 42)"
      />
    </svg>
  );
}

type Placed = { node: MapNode; x: number; y: number; labelSide: "left" | "right"; header: boolean };

function placeNodes(nodes: MapNode[]): Placed[] {
  let y = 78;
  let lastLevel = 0;
  return nodes.map((node, index) => {
    if (node.level !== lastLevel) {
      y += node.level === 1 ? 16 : 34;
      lastLevel = node.level;
    }
    const left = node.indexInLevel % 2 === 0;
    const spot: Placed = { node, x: left ? 108 : 252, y, labelSide: left ? "right" : "left", header: index === 0 };
    y += 124;
    return spot;
  });
}

function pathThrough(spots: Placed[]) {
  if (!spots.length) return "";
  let d = `M ${spots[0].x} ${spots[0].y}`;
  for (let index = 1; index < spots.length; index += 1) {
    const previous = spots[index - 1];
    const current = spots[index];
    const mid = (previous.y + current.y) / 2;
    d += ` C ${previous.x} ${mid}, ${current.x} ${mid}, ${current.x} ${current.y}`;
  }
  return d;
}

function useSaleClock(enabled: boolean) {
  const [label, setLabel] = useState("48:00:00");
  useEffect(() => {
    if (!enabled) return;
    const stored = Number(window.localStorage.getItem(SALE_KEY));
    const ends = stored > Date.now() ? stored : Date.now() + 48 * 60 * 60 * 1000;
    if (stored !== ends) window.localStorage.setItem(SALE_KEY, String(ends));
    const tick = () => {
      const left = Math.max(0, ends - Date.now());
      const hours = Math.floor(left / 3600000);
      const minutes = Math.floor((left % 3600000) / 60000);
      const seconds = Math.floor((left % 60000) / 1000);
      const text = [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
      setLabel(text);
    };
    const id = window.setInterval(tick, 1000);
    const start = window.setTimeout(tick, 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(start);
    };
  }, [enabled]);
  return label;
}

function LanternGarden() {
  return (
    <svg className="pointer-events-none absolute inset-x-0 top-0 h-[760px] w-full" viewBox="0 0 390 760" preserveAspectRatio="xMidYMin slice" aria-hidden>
      <ellipse cx="70" cy="90" rx="54" ry="22" fill="white" opacity="0.7" />
      <ellipse cx="300" cy="130" rx="70" ry="24" fill="white" opacity="0.65" />
      <path d="M0 430 C 80 390, 140 470, 210 430 S 330 360, 390 420 V 760 H 0 Z" fill="#d7efe4" />
      <path d="M0 500 C 90 460, 160 540, 240 500 S 340 450, 390 500 V 760 H 0 Z" fill="#c6e4d4" />
      <g transform="translate(118 250)">
        <rect x="28" y="120" width="12" height="70" rx="4" fill="#8d5a3c" />
        <rect x="116" y="120" width="12" height="70" rx="4" fill="#8d5a3c" />
        <path d="M78 28 a 62 62 0 0 1 0 124 a 62 62 0 0 1 0 -124" fill="none" stroke="#e23d2b" strokeWidth="10" />
        <circle cx="78" cy="90" r="36" fill="#fff6ea" />
        <path d="M62 96 h32 v18 h-32 z" fill="#f0b429" />
        <path d="M70 78 h16 v18 h-16 z" fill="#0f8f72" />
      </g>
      <path d="M40 560 Q 90 500 70 430" fill="none" stroke="#1f8a70" strokeWidth="6" strokeLinecap="round" />
      <path d="M70 470 Q 40 490 24 530" fill="none" stroke="#147a62" strokeWidth="3" />
      <path d="M68 500 Q 110 520 96 560" fill="none" stroke="#147a62" strokeWidth="3" />
      <ellipse cx="200" cy="640" rx="90" ry="22" fill="#8fd0c4" />
      <path d="M150 630 Q 200 600 250 630" fill="none" stroke="#fffaf3" strokeWidth="6" />
      <g transform="translate(46 168)">
        <rect x="8" y="10" width="22" height="28" rx="8" fill="#e23d2b" />
        <path d="M19 38 v16" stroke="#c98412" strokeWidth="2" />
      </g>
      <g transform="translate(300 210)">
        <rect x="8" y="10" width="22" height="28" rx="8" fill="#f0b429" />
        <path d="M19 38 v16" stroke="#c98412" strokeWidth="2" />
      </g>
    </svg>
  );
}
