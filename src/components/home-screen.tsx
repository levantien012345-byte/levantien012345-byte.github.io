"use client";

import { Check, ClipboardList, Crown, Lock, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  nodesInLevel,
  topicProgress,
  visualState,
  type MapNode,
  type NodeVisual,
} from "@/lib/course";
import { useLocale, useText } from "@/i18n/locale";
import { displayLevelWords } from "@/lib/level-words";
import { wordsLearnedInLevel } from "@/lib/learn";
import { LEVEL_THEMES, nodeIconForTopic, themeForLevel, type LevelTheme } from "@/lib/home-themes";
import { HomeAdButton } from "./home-ad";
import { lessonBest } from "@/lib/lesson-points";
import { useLearning } from "./providers";
import { XU_UNLOCK } from "@/lib/unlock";
import { lessonHasContent, reviewOpenCount } from "@/lib/review-unlock";
import { courseOrder, FREE_COURSE_TOPICS, isNextLevel, isNextTopic, levelCost, levelOpen, topicAccess } from "@/lib/unlock-xu";

/** This release ships levels 1–7. */
const RELEASE_LEVELS = 7;
const LEVEL_LIST = [1, 2, 3, 4, 5, 6, 7] as const;

const STARS = [
  { x: 14, y: 18, s: 3, o: 0.45 },
  { x: 82, y: 14, s: 2.5, o: 0.35 },
  { x: 24, y: 36, s: 2, o: 0.3 },
  { x: 88, y: 42, s: 3, o: 0.4 },
  { x: 10, y: 58, s: 2.5, o: 0.35 },
  { x: 74, y: 64, s: 2, o: 0.3 },
  { x: 18, y: 78, s: 3, o: 0.4 },
  { x: 91, y: 82, s: 2.5, o: 0.35 },
  { x: 64, y: 26, s: 2, o: 0.25 },
  { x: 42, y: 72, s: 2, o: 0.25 },
];

export function HomeScreen() {
  const text = useText();
  const locale = useLocale();
  const { progress, premium, dismissWelcome } = useLearning();
  const [activeLevel, setActiveLevel] = useState(1);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const sectionRefs = useRef<Record<number, HTMLElement | null>>({});

  const levelData = useMemo(
    () =>
      LEVEL_LIST.map((levelNo) => {
        const nodes = nodesInLevel(levelNo);
        const placed = placeNodes3D(nodes);
        return { levelNo, nodes, placed, theme: themeForLevel(levelNo) };
      }),
    [],
  );

  // Silky 60fps level detection via IntersectionObserver (zero per-pixel React re-renders).
  useEffect(() => {
    const els = LEVEL_LIST.map((n) => sectionRefs.current[n]).filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        let best: { level: number; ratio: number } | null = null;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const lv = Number(entry.target.getAttribute("data-level-section"));
          if (!best || entry.intersectionRatio > best.ratio) {
            best = { level: lv, ratio: entry.intersectionRatio };
          }
        }
        if (best && best.level >= 1 && best.level <= RELEASE_LEVELS) {
          setActiveLevel(best.level);
        }
      },
      { rootMargin: "-22% 0px -55% 0px", threshold: [0, 0.05, 0.15, 0.35, 0.6] },
    );
    for (const el of els) obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    document.getElementById("node-current")?.scrollIntoView({ block: "center" });
  }, []);

  function jumpToLevel(levelNo: number) {
    setActiveLevel(levelNo);
    setPickerOpen(false);
    const el = sectionRefs.current[levelNo];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "ArrowRight") jumpToLevel((activeLevel % RELEASE_LEVELS) + 1);
      if (event.key === "ArrowLeft") jumpToLevel(((activeLevel + RELEASE_LEVELS - 2) % RELEASE_LEVELS) + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeLevel]);

  const activeData = levelData[activeLevel - 1] ?? levelData[0];
  const doneTopics = activeData.nodes.filter((n) => visualState(n, activeData.nodes, progress, premium) === "done").length;
  const totalTopics = activeData.nodes.length;
  const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;
  const learnedWords = wordsLearnedInLevel(progress, activeLevel);
  const totalWords = displayLevelWords(activeLevel, locale);
  const activeTheme = themeForLevel(activeLevel);

  return (
    <div
      className="relative min-h-dvh text-white"
      style={{
        backgroundColor: activeTheme.solid,
        WebkitOverflowScrolling: "touch",
      }}
      data-home-3d
      data-active-level={activeLevel}
    >
      {/* 7 GPU-composited full-bleed per-level backdrops (L1–L7) for silky 60fps transitions */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
        {LEVEL_LIST.map((lv) => {
          const t = LEVEL_THEMES[lv];
          return (
            <div
              key={lv}
              data-level-bg={lv}
              className="absolute inset-0 will-change-[opacity] transition-opacity duration-500 ease-out"
              style={{
                background: t.bg,
                opacity: activeLevel === lv ? 1 : 0,
              }}
            />
          );
        })}
        {/* Subtle ambient stars */}
        {STARS.map((st, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-white"
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              width: st.s,
              height: st.s,
              opacity: st.o,
            }}
          />
        ))}
      </div>

      {/* Fixed top header */}
      <header className="sticky top-0 z-20 px-3 pt-[max(0.55rem,env(safe-area-inset-top))] pb-2 backdrop-blur-[6px]" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0) 100%)" }}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            data-level-pill
            onClick={() => setPickerOpen((o) => !o)}
            aria-label={text("Đổi cấp")}
            aria-expanded={pickerOpen}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-white/30 bg-white/12 text-base font-extrabold text-white shadow-md backdrop-blur-md active:scale-95"
          >
            L{activeLevel}
          </button>

          {/* v38: Home top-center "▶ QC +1 xu" rewarded-ad button */}
          <HomeAdButton />

          <Link
            href="/toi/"
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-3 text-white shadow-md backdrop-blur-md active:scale-95"
            aria-label={text("Bạn có {n} xu", { n: Math.floor(progress.xu) })}
            data-xu-pill
          >
            <span className="text-base leading-none" aria-hidden>🪙</span>
            <span className="text-sm font-extrabold whitespace-nowrap tabular-nums">
              {text("{n} xu", { n: Math.floor(progress.xu) })}
            </span>
            <Crown className="h-4 w-4 text-[#f8c948]" fill="#f8c948" aria-hidden />
          </Link>
        </div>

        {/* Dynamic per-level stats row */}
        <div className="mt-2 flex items-center justify-between px-2 text-[12px] font-extrabold text-white/95 tabular-nums" data-level-stats>
          <span>{text("Hoàn thành {n}%", { n: pct })}</span>
          <span>{text("Chủ đề {done}/{total}", { done: doneTopics, total: totalTopics })}</span>
          <span>{text("Từ vựng {learned}/{total}", { learned: learnedWords, total: totalWords })}</span>
        </div>

        {/* Quick level jumper when tapping L1..L7 pill */}
        {pickerOpen ? (
          <div className="mt-2 flex items-center justify-between gap-1 rounded-2xl border border-white/20 bg-black/35 p-1.5 backdrop-blur-md" data-level-picker>
            {LEVEL_LIST.map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => jumpToLevel(lv)}
                className={`h-8 flex-1 rounded-xl text-xs font-extrabold transition-colors ${activeLevel === lv ? "bg-white text-ink shadow-xs" : "text-white/85 hover:bg-white/15"}`}
              >
                L{lv}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      {!progress.welcomed ? (
        <button
          type="button"
          className="relative z-10 mx-4 mt-2 block rounded-2xl border border-white/20 bg-white/14 px-3.5 py-2.5 text-left text-xs leading-5 font-bold text-white shadow-sm backdrop-blur-md"
          onClick={dismissWelcome}
        >
          <b>{text("Tiểu Long:")}</b>{" "}
          {text(XU_UNLOCK ? "Đi theo đường học 3D. Học xong một bài rồi đổi xu mở bài sau." : "Đi theo đường học 3D. Làm xong một bài thì bài sau mở.")}
        </button>
      ) : null}

      {/* Continuous 7-level 3D S-curve journey */}
      <div className="relative z-10 pb-28">
        {levelData.map(({ levelNo, nodes, placed, theme }) => {
          const sectionHeight = (placed.at(-1)?.y ?? 200) + 150;
          const allDone = nodes.length > 0 && nodes.every((n) => visualState(n, nodes, progress, premium) === "done");
          return (
            <section
              key={levelNo}
              ref={(el) => { sectionRefs.current[levelNo] = el; }}
              data-level-section={levelNo}
              className="relative mx-auto w-[390px] max-w-full scroll-mt-24 pt-2"
            >
              {/* Level banner divider */}
              <div className="mx-4 mb-2 flex items-center justify-between rounded-2xl border border-white/20 bg-white/10 px-3.5 py-2 backdrop-blur-xs">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20 text-xs font-extrabold">
                    L{levelNo}
                  </span>
                  <span className="text-sm font-extrabold text-white">
                    {nodes[0] ? text(nodes[0].levelTitle) : `L${levelNo}`}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-white/80">
                  {text("{n} chủ đề", { n: nodes.length })}
                </span>
              </div>

              <div className="lesson-map relative mx-auto w-[390px] max-w-full" style={{ height: sectionHeight }}>
                <Ribbon3D spots={placed} height={sectionHeight} theme={theme} levelNo={levelNo} />
                {placed.map((spot) => (
                  <MapNode3D
                    key={spot.node.topic.slug}
                    spot={spot}
                    state={visualState(spot.node, nodes, progress, premium)}
                    ratio={topicProgress(progress, spot.node.topic)}
                    theme={theme}
                    onLocked={() => setNotice(text("Học xong bài trước để mở"))}
                  />
                ))}
                {/* Level trophy at the end of each level */}
                <div
                  className={`absolute left-[118px] -translate-x-1/2 text-center ${allDone ? "" : "opacity-75"}`}
                  style={{ top: (placed.at(-1)?.y ?? 0) + 64 }}
                >
                  <div className={`mx-auto grid h-14 w-14 place-items-center rounded-full text-2xl shadow-lg ${allDone ? "bg-gold" : "border border-white/25 bg-white/15 backdrop-blur-xs"}`}>
                    🏆
                  </div>
                  <p className="mt-1 text-[11px] font-extrabold text-white/90">
                    {allDone ? text("Cúp cấp {level}", { level: levelNo }) : text("Hết bài sẽ nhận cúp")}
                  </p>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Right floating buttons: Nhiệm vụ (top-right) & Ôn tập (mid-right) */}
      <aside className="pointer-events-none fixed top-[max(8.5rem,calc(env(safe-area-inset-top)+7.6rem))] right-3 z-20 flex flex-col items-center gap-5 min-[900px]:right-[calc(50%-230px)]">
        <FloatingAction href="/nhiem-vu/" label={text("Nhiệm vụ")} icon={<ClipboardList className="h-6 w-6 text-[#ffe7a3]" />} />
        <FloatingAction href="/on-tap/" label={text("Ôn tập")} icon={<RefreshCw className="h-6 w-6 text-[#9ef4ff]" />} />
      </aside>

      {notice ? (
        <p
          className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-xs rounded-full bg-black/80 px-4 py-2 text-center text-sm font-bold text-white shadow-lg backdrop-blur-md"
          onClick={() => setNotice("")}
        >
          {notice}
        </p>
      ) : null}
    </div>
  );
}

function FloatingAction({ href, label, icon }: { href: string; label: string; icon: React.ReactNode }) {
  return (
    <Link href={href} className="pointer-events-auto grid w-16 justify-items-center text-center active:scale-95">
      <span className="grid h-13 w-13 place-items-center rounded-2xl border border-white/22 bg-black/28 shadow-[0_8px_18px_rgba(0,0,0,0.28)] backdrop-blur-md">
        {icon}
      </span>
      <span className="mt-1 text-[11px] font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
        {label}
      </span>
    </Link>
  );
}

type Placed3D = { node: MapNode; x: number; y: number };

/** Smooth S-curve along the left-center column with generous 148px spacing so zero nodes ever overlap. */
function placeNodes3D(nodes: MapNode[]): Placed3D[] {
  const startY = 82;
  const stepY = 148;
  return nodes.map((node, index) => {
    const wave = Math.sin(index * 0.92 + 0.4) * 34;
    const x = Math.round(108 + wave);
    const y = startY + index * stepY;
    return { node, x, y };
  });
}

/**
 * 3D bevelled S-curve SVG ribbon (matching v39 mockup 1v2.html) with side extrusion,
 * soft glow, glossy gradient fill, sheen, and luminous left & right rim strokes.
 */
function Ribbon3D({ spots, height, theme, levelNo }: { spots: Placed3D[]; height: number; theme: LevelTheme; levelNo: number }) {
  const { poly, leftD, rightD } = useMemo(() => {
    if (spots.length === 0) return { poly: "", leftD: "", rightD: "" };
    const samples: Array<[number, number]> = [];
    const totalSteps = Math.max(24, spots.length * 10);
    const first = spots[0];
    const last = spots[spots.length - 1];
    const yStart = Math.max(12, first.y - 54);
    const yEnd = Math.min(height - 20, last.y + 72);

    // Smooth Catmull-Rom / sine-interpolated centerline through all spots
    for (let s = 0; s <= totalSteps; s++) {
      const t = s / totalSteps;
      const y = yStart + t * (yEnd - yStart);
      const idxF = (y - first.y) / 148;
      const x = 108 + Math.sin(idxF * 0.92 + 0.4) * 34;
      samples.push([x, y]);
    }

    const L: Array<[number, number]> = [];
    const R: Array<[number, number]> = [];
    const halfWidth = 24;
    for (let i = 0; i < samples.length; i++) {
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(samples.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const denom = Math.max(Math.abs(nx), 0.58);
      L.push([samples[i][0] + (nx * halfWidth) / denom, samples[i][1] + ny * halfWidth * 0.35]);
      R.push([samples[i][0] - (nx * halfWidth) / denom, samples[i][1] - ny * halfWidth * 0.35]);
    }
    const toD = (pts: Array<[number, number]>) =>
      pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
    const lPath = toD(L);
    const rPath = toD(R);
    const closed = `${lPath} ${R.slice().reverse().map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ")} Z`;
    return { poly: closed, leftD: lPath, rightD: rPath };
  }, [spots, height]);

  if (!poly) return null;
  const uid = `rib-l${levelNo}`;

  return (
    <svg
      className="pointer-events-none absolute inset-x-0 top-0 w-full"
      style={{ height }}
      viewBox={`0 0 390 ${height}`}
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id={`${uid}-fill`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
          <stop offset="0" stopColor={theme.ribbonTop} stopOpacity="0.62" />
          <stop offset="0.5" stopColor={theme.ribbonMid} stopOpacity="0.54" />
          <stop offset="1" stopColor={theme.ribbonBottom} stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={`${uid}-edge`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
          <stop offset="0" stopColor={theme.ribbonEdgeTop} stopOpacity="0.72" />
          <stop offset="1" stopColor={theme.ribbonEdgeBottom} stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={height}>
          <stop offset="0" stopColor={theme.ribbonSideTop} stopOpacity="0.45" />
          <stop offset="1" stopColor={theme.ribbonSideBottom} stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* 3D extruded shadow side */}
      <path d={poly} fill={`url(#${uid}-side)`} transform="translate(5 8)" />
      {/* Soft luminous outer halo */}
      <path d={poly} fill="none" stroke={theme.ribbonGlow} strokeOpacity="0.26" strokeWidth="10" />
      {/* Glossy ribbon body */}
      <path d={poly} fill={`url(#${uid}-fill)`} />
      <path d={poly} fill={`url(#${uid}-sheen)`} />
      {/* Luminous bevel rims */}
      <path d={leftD} fill="none" stroke={`url(#${uid}-edge)`} strokeWidth="2.8" strokeLinecap="round" />
      <path d={rightD} fill="none" stroke={`url(#${uid}-edge)`} strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

function MapNode3D({
  spot,
  state,
  ratio,
  theme,
  onLocked,
}: {
  spot: Placed3D;
  state: NodeVisual;
  ratio: number;
  theme: LevelTheme;
  onLocked: () => void;
}) {
  const text = useText();
  const { progress } = useLearning();
  const { node } = spot;
  const title = text(node.topic.titles ?? node.topic.title);
  const isCurrent = state === "current";
  const isDone = state === "done";
  const isLocked = state === "locked" || state === "premium" || state === "xu";
  const soon = !lessonHasContent(node.topic.slug);

  const xuHref = XU_UNLOCK && !levelOpen(progress, node.level) ? `/mo-cap/?cap=${node.level}` : `/mo-cap/?bai=${node.topic.slug}`;
  const href = state === "premium" ? "/mua-goi/?gate=1" : state === "xu" ? (XU_UNLOCK ? xuHref : "/mo-cap/") : `/bai/?id=${node.topic.slug}`;

  const price = !XU_UNLOCK || (state !== "xu" && state !== "locked")
    ? 0
    : !levelOpen(progress, node.level)
      ? (state === "xu" && isNextLevel(progress, node.level) ? levelCost(node.level) : 0)
      : isNextTopic(progress, node.topic.slug)
        ? (() => { const access = topicAccess(progress, node.topic.slug); return access.state === "need-xu" || access.state === "need-previous" ? access.cost : 0; })()
        : 0;

  const label = price ? `${text(node.code)} ${title} · ${text("{n} xu", { n: price })}` : `${text(node.code)} ${title}`;
  const iconSrc = nodeIconForTopic(node.topic.title, node.topic.slug);
  const stepsDone = Math.round(Math.min(1, Math.max(0, ratio)) * 6);
  const best = lessonBest(node.topic.slug);

  const discW = isCurrent ? 124 : 98;
  const discH = isCurrent ? 42 : 34;

  const platformVisual = (
    <div className="relative flex flex-col items-center" style={{ width: discW }}>
      {/* Floating 3D icon */}
      <div className={`relative z-10 flex items-center justify-center transition-transform ${isCurrent ? "-mb-3 h-[74px] w-[74px]" : "-mb-2.5 h-[58px] w-[58px]"}`}>
        {soon ? (
          <span className="grid h-13 w-13 place-items-center rounded-2xl border border-white/30 bg-white/18 text-2xl shadow-md backdrop-blur-xs">⏳</span>
        ) : iconSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={iconSrc}
            alt=""
            width={isCurrent ? 74 : 58}
            height={isCurrent ? 74 : 58}
            className={`h-full w-full object-contain drop-shadow-[0_10px_10px_rgba(0,0,0,0.42)] ${isLocked ? "opacity-85 saturate-75" : ""}`}
          />
        ) : (
          <span
            className={`grid place-items-center rounded-2xl border border-white/35 bg-gradient-to-br from-white/35 to-white/12 shadow-[0_10px_18px_rgba(0,0,0,0.34)] backdrop-blur-xs ${isCurrent ? "h-16 w-16 text-4xl" : "h-13 w-13 text-3xl"} ${isLocked ? "opacity-80" : ""}`}
            aria-hidden
          >
            {node.icon}
          </span>
        )}
        {isDone ? (
          <span className="absolute -right-1 -bottom-0.5 grid h-6 w-6 place-items-center rounded-full bg-[#22c55e] text-white shadow-md ring-2 ring-white">
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        ) : null}
        {best > 0 ? (
          <span className="absolute -top-1.5 right-0 rounded-full bg-[#f5b726] px-1.5 py-0.5 text-[10px] font-extrabold text-ink shadow-sm">
            {best}
          </span>
        ) : null}
      </div>

      {/* Contact shadow under icon */}
      <span
        className="pointer-events-none relative z-[7] -mb-2 block rounded-full"
        style={{
          width: discW * 0.56,
          height: 10,
          background: `radial-gradient(ellipse, ${theme.discShadow}, transparent 72%)`,
        }}
        aria-hidden
      />

      {/* Glossy 3D oval disc platform */}
      <div
        className="relative z-[6] rounded-full"
        style={{
          width: discW,
          height: discH,
          background: `radial-gradient(ellipse at 42% 30%, ${theme.discTop} 0%, ${theme.discMid} 58%, ${theme.discBottom} 100%)`,
          boxShadow: `0 7px 0 ${theme.discBottom}, 0 14px 20px ${theme.discShadow}, inset 0 2px 3px ${theme.discRim}`,
        }}
      >
        {price > 0 ? (
          <span
            className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#f6c453] px-2 py-0.5 text-[11px] leading-none font-extrabold whitespace-nowrap text-ink shadow-md"
            data-xu-cost
          >
            🪙 {price}
          </span>
        ) : null}
      </div>
    </div>
  );

  return (
    <div
      id={isCurrent ? "node-current" : undefined}
      className="absolute flex items-center gap-3.5"
      style={{
        left: Math.max(10, spot.x - discW / 2),
        top: spot.y - (isCurrent ? 64 : 52),
        width: 324,
      }}
    >
      {/* Left: 3D platform + icon */}
      {soon ? (
        <div className="shrink-0 opacity-65" role="img" aria-disabled="true" aria-label={`${label} · ${text("Sắp có")}`} data-coming-soon>
          {platformVisual}
        </div>
      ) : state === "locked" ? (
        <button type="button" className="shrink-0 active:scale-95" onClick={onLocked} aria-label={label}>
          {platformVisual}
        </button>
      ) : (
        <Link href={href} className="shrink-0 active:scale-95" aria-label={label}>
          {platformVisual}
        </Link>
      )}

      {/* Right: Label + progress bar + MỞ button for active node (kept clear of right floating buttons) */}
      <div className="min-w-0 flex-1 pr-12 text-left">
        <div className="flex items-center gap-1.5">
          {isLocked ? (
            <Lock className="h-3.5 w-3.5 shrink-0 text-white/75" aria-hidden />
          ) : isDone ? (
            <Check className="h-4 w-4 shrink-0 text-[#86efac]" strokeWidth={3} aria-hidden />
          ) : (
            <span className="text-sm leading-none" aria-hidden>😊</span>
          )}
          <p className={`truncate font-extrabold leading-tight ${isCurrent ? "text-[18px] text-white" : "text-[14px] text-white/92"}`}>
            {title}
          </p>
        </div>

        {/* Progress bar + X/6 */}
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full transition-[width] duration-300"
              style={{
                width: `${Math.max(isDone ? 100 : stepsDone > 0 ? Math.round((stepsDone / 6) * 100) : 0, 0)}%`,
                backgroundColor: theme.barFill,
              }}
            />
          </div>
          <span className="shrink-0 text-[11px] font-extrabold text-white/80 tabular-nums">
            {isDone ? "6/6" : `${stepsDone}/6`}
          </span>
        </div>

        {/* Sub-notes for coming-soon, xu unlock, or premium gate */}
        {soon ? (
          <p className="mt-1 text-[11px] font-extrabold text-white/70">{text("Sắp có")}</p>
        ) : price > 0 ? (
          <p className="mt-1 text-[11px] font-extrabold text-[#ffe48a]">{text("Mở bằng {n} xu", { n: price })}</p>
        ) : XU_UNLOCK && state === "premium" && courseOrder(node.topic.slug) === Math.max(FREE_COURSE_TOPICS, reviewOpenCount()) ? (
          <p className="mt-1 text-[11px] font-extrabold text-[#ffe48a]">👑 {text("Mở bằng gói học")}</p>
        ) : null}

        {/* Prominent MỞ button on the active/current node */}
        {isCurrent && !soon ? (
          <Link
            href={href}
            data-open-current
            className="mt-2 inline-flex h-10 min-w-[116px] items-center justify-center rounded-2xl border px-5 text-sm font-extrabold tracking-wide text-white shadow-[0_6px_14px_rgba(0,0,0,0.28)] active:scale-95"
            style={{ backgroundColor: theme.ctaBg, borderColor: theme.ctaBorder }}
          >
            {text("MỞ")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
