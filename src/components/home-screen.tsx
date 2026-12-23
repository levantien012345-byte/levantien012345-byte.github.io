"use client";

import { Check, ChevronDown, ClipboardList, Crown, Lock, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import { useLearning } from "./providers";
import { XU_UNLOCK } from "@/lib/unlock";
import { lessonHasContent, reviewOpenCount } from "@/lib/review-unlock";
import { useBeginnerIntroReview, useBeginnerIntroState } from "@/lib/beginner-intro";
import { courseOrder, FREE_COURSE_TOPICS, isNextLevel, isNextTopic, levelCost, levelOpen, topicAccess } from "@/lib/unlock-xu";

/** This release ships levels 1–7, each as its own standalone 3D screen. */
function readSavedHomeLevel() {
  if (typeof window === "undefined") return 1;
  try {
    const saved = Number(sessionStorage.getItem("sayhi.homeLevel"));
    return Number.isInteger(saved) && saved >= 1 && saved <= 7 ? saved : 1;
  } catch {
    return 1;
  }
}
const RELEASE_LEVELS = 7;
const LEVEL_LIST = [1, 2, 3, 4, 5, 6, 7] as const;

const DUST = [
  { x: 14, y: 18, s: 3, o: 0.55 },
  { x: 82, y: 14, s: 2.5, o: 0.42 },
  { x: 24, y: 36, s: 2, o: 0.36 },
  { x: 88, y: 42, s: 3, o: 0.48 },
  { x: 10, y: 58, s: 2.5, o: 0.40 },
  { x: 74, y: 64, s: 2, o: 0.36 },
  { x: 18, y: 78, s: 3, o: 0.46 },
  { x: 91, y: 82, s: 2.5, o: 0.40 },
  { x: 64, y: 26, s: 2, o: 0.30 },
  { x: 42, y: 72, s: 2, o: 0.30 },
];

export function HomeScreen() {
  const text = useText();
  const locale = useLocale();
  const { progress, premium, dismissWelcome } = useLearning();
  // v39: start on the standalone level screen the learner was on (e.g. after Back from a topic detail).
  const [mapLevel, setMapLevel] = useState(readSavedHomeLevel);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<HTMLDivElement | null>(null);

  // Precompute level metadata for the L1–L7 switcher (titles + topic counts).
  const levelSummaries = useMemo(
    () =>
      LEVEL_LIST.map((lv) => {
        const list = nodesInLevel(lv);
        return {
          level: lv,
          title: list[0]?.levelTitle ?? `Cấp ${lv}`,
          count: list.length,
          theme: LEVEL_THEMES[lv],
        };
      }),
    [],
  );

  // Standalone screen: ONLY compute & render the currently selected level's topics.
  const nodes = useMemo(() => nodesInLevel(mapLevel), [mapLevel]);
  const theme = themeForLevel(mapLevel);

  const states = useMemo(
    () => nodes.map((n) => visualState(n, nodes, progress, premium)),
    [nodes, progress, premium],
  );

  const currentIdx = useMemo(() => {
    const idx = states.indexOf("current");
    return idx >= 0 ? idx : 0;
  }, [states]);

  const placed = useMemo(() => placeNodes3D(nodes, currentIdx), [nodes, currentIdx]);
  const bottomY = placed.reduce((m, s) => Math.max(m, s.y), 0);
  const topY = placed.reduce((m, s) => Math.min(m, s.y), Number.POSITIVE_INFINITY);
  // Extra room under the foreground start so it can sit in the bottom focus zone (~70% of the viewport).
  const mapHeight = bottomY + 420;
  // v43: the trophy badge + label sit well above the top-most lesson; its 3D icon rises ~80px above the node top.
  const trophySpot = placed.reduce((acc, cur) => (cur.y < acc.y ? cur : acc), placed[0]);
  const trophyTop = Math.max(6, (Number.isFinite(topY) ? topY : TOP_START_Y) - TROPHY_LIFT);

  // Close level switcher on outside click or Escape.
  useEffect(() => {
    if (!pickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onEsc);
    };
  }, [pickerOpen]);

  // v43: the 3D road runs bottom-to-top, so a fresh page sits at the END (trophy) of the map unless we move it.
  // Land on the active/starting topic in the bottom foreground focus zone: instant, before paint, on mount,
  // on level switch, and right after the Beginner Intro overlay (which scrolls to 0) is skipped/finished.
  const introState = useBeginnerIntroState();
  const introReview = useBeginnerIntroReview();
  const introCovering = introState === "pending" || introReview;
  const userScrolledRef = useRef(false);

  useLayoutEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    userScrolledRef.current = false;
    let programmaticUntil = 0;
    let lastSet = -1;
    const scroller = () => document.scrollingElement ?? document.documentElement;
    const targetTop = () => {
      const target =
        document.getElementById("node-current") ??
        map.querySelector<HTMLElement>(`[data-node-slug="${nodes[0]?.topic.slug ?? ""}"]`) ??
        map.querySelector<HTMLElement>("[data-depth-node]");
      if (!target) return 0;
      const zoom = mapZoom(map);
      const centerY = Number(target.dataset.depthY ?? 0) * zoom;
      const mapTop = map.getBoundingClientRect().top + window.scrollY;
      const focus = window.innerHeight * FOCUS_RATIO;
      const maxTop = Math.max(0, scroller().scrollHeight - window.innerHeight);
      return Math.min(maxTop, Math.max(0, Math.round(mapTop + centerY - focus)));
    };
    const apply = () => {
      if (userScrolledRef.current || introCovering) return;
      const top = targetTop();
      programmaticUntil = performance.now() + 120;
      lastSet = top;
      window.scrollTo(0, top);
      const se = scroller();
      if (Math.abs(se.scrollTop - top) > 1) se.scrollTop = top;
      applyDepthPerspective(map);
    };
    const markUser = () => {
      userScrolledRef.current = true;
    };
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"].includes(e.key)) markUser();
    };
    const onDriftCheck = () => {
      if (performance.now() < programmaticUntil) return;
      if (lastSet >= 0 && Math.abs(window.scrollY - lastSet) > 4 && Math.abs(window.scrollY - targetTop()) > 4) markUser();
    };
    apply();
    const raf1 = requestAnimationFrame(() => {
      apply();
      requestAnimationFrame(apply);
    });
    const timers = [60, 160, 320, 640, 1100, 1800].map((ms) => window.setTimeout(apply, ms));
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) apply();
    }).catch(() => {});
    const onLoad = () => apply();
    const onResize = () => apply();
    window.addEventListener("load", onLoad);
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    window.visualViewport?.addEventListener("resize", onResize);
    window.addEventListener("wheel", markUser, { passive: true });
    window.addEventListener("touchmove", markUser, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onDriftCheck, { passive: true });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("load", onLoad);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", markUser);
      window.removeEventListener("touchmove", markUser);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onDriftCheck);
    };
  }, [mapLevel, placed, introCovering, nodes]);

  // 60fps GPU depth perspective (gan to / xa nho): passive scroll listener + rAF, direct DOM writes, no React state.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      applyDepthPerspective(map);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    applyDepthPerspective(map);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [mapLevel, placed, introCovering]);

  function selectLevel(lv: number) {
    setMapLevel(lv);
    try {
      sessionStorage.setItem("sayhi.homeLevel", String(lv));
    } catch {
      // ignore
    }
    setPickerOpen(false);
    setNotice("");
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "ArrowRight") selectLevel((mapLevel % RELEASE_LEVELS) + 1);
      if (event.key === "ArrowLeft") selectLevel(((mapLevel + RELEASE_LEVELS - 2) % RELEASE_LEVELS) + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mapLevel]);

  const doneTopics = states.filter((s) => s === "done").length;
  const totalTopics = nodes.length;
  const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;
  const learnedWords = wordsLearnedInLevel(progress, mapLevel);
  const totalWords = displayLevelWords(mapLevel, locale);
  const allDone = totalTopics > 0 && doneTopics === totalTopics;

  return (
    <div
      className="relative min-h-dvh overflow-x-clip text-white"
      style={{
        backgroundColor: theme.solid,
        WebkitOverflowScrolling: "touch",
      }}
      data-home-3d
      data-active-level={mapLevel}
    >
      {/* Fixed GPU-composited atmospheric depth backdrop for the current level (zero scroll jank) */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{ transform: "translateZ(0)" }}
        data-level-bg={mapLevel}
        aria-hidden
      >
        <div className="absolute inset-0" style={{ background: theme.bg }} />
        {/* Volumetric glowing orbs */}
        {theme.orbs.map((orb, idx) => (
          <span
            key={idx}
            className="absolute rounded-full"
            style={{
              left: orb.x,
              top: orb.y,
              width: orb.size,
              height: orb.size,
              transform: "translate(-50%, -50%)",
              background: `radial-gradient(circle, ${orb.color} 0%, rgba(255,255,255,0) 68%)`,
            }}
          />
        ))}
        {/* Soft diagonal volumetric light rays */}
        <div
          className="absolute inset-0 opacity-80"
          style={{
            background: `linear-gradient(115deg, rgba(255,255,255,0) 30%, ${theme.ray} 42%, rgba(255,255,255,0) 52%), linear-gradient(115deg, rgba(255,255,255,0) 55%, ${theme.ray} 64%, rgba(255,255,255,0) 74%)`,
          }}
        />
        {/* Soft edge vignette */}
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(120% 80% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.28) 100%)",
          }}
        />
        {/* Ambient starlight dust */}
        {DUST.map((st, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-white"
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              width: st.s,
              height: st.s,
              opacity: st.o,
              boxShadow: "0 0 6px 1px rgba(255,255,255,0.45)",
            }}
          />
        ))}
      </div>

      {/* Fixed top glossy header */}
      <header
        className="sticky top-0 z-30 px-3 pt-[max(0.55rem,env(safe-area-inset-top))] pb-2.5"
        style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.24) 0%, rgba(0,0,0,0.06) 72%, rgba(0,0,0,0) 100%)" }}
      >
        <div className="mx-auto max-w-[430px]">
          <div className="flex items-center justify-between gap-2">
            {/* Glossy top-left Level Switcher pill (L1 ▾ .. L7 ▾) */}
            <div ref={pickerRef} className="relative">
              <button
                type="button"
                data-level-pill
                onClick={() => setPickerOpen((o) => !o)}
                aria-label={text("Đổi cấp")}
                aria-expanded={pickerOpen}
                className="flex h-11 shrink-0 items-center gap-1 rounded-full border border-white/35 bg-white/16 px-3.5 text-[15px] font-black text-white shadow-[0_6px_18px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-md active:scale-95"
              >
                <span>L{mapLevel}</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${pickerOpen ? "rotate-180" : ""}`} aria-hidden />
              </button>

              {pickerOpen ? (
                <div
                  data-level-picker
                  className="absolute top-[calc(100%+8px)] left-0 z-50 w-[238px] overflow-hidden rounded-2xl border border-white/25 bg-[#120e28]/92 p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.48)] backdrop-blur-xl"
                >
                  {levelSummaries.map((item) => {
                    const active = item.level === mapLevel;
                    return (
                      <button
                        key={item.level}
                        type="button"
                        data-level-option={item.level}
                        onClick={() => selectLevel(item.level)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                          active ? "bg-white/20 text-white" : "text-white/85 hover:bg-white/10"
                        }`}
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white/40"
                          style={{ backgroundColor: item.theme.dot }}
                          aria-hidden
                        />
                        <span className="w-7 shrink-0 text-xs font-black tracking-wide">L{item.level}</span>
                        <span className="min-w-0 flex-1 truncate text-xs font-bold">{text(item.title)}</span>
                        {active ? <Check className="h-4 w-4 shrink-0 text-white" aria-hidden /> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* v38: Home top-center "▶ QC +1 xu" rewarded-ad button */}
            <HomeAdButton />

            <Link
              href="/toi/"
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 text-white shadow-[0_6px_18px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-md active:scale-95"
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
          <div
            className="mt-2 flex items-center justify-between px-2 text-[12px] font-extrabold text-white/95 drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)] tabular-nums"
            data-level-stats
          >
            <span>{text("Hoàn thành {n}%", { n: pct })}</span>
            <span>{text("Chủ đề {done}/{total}", { done: doneTopics, total: totalTopics })}</span>
            <span>{text("Từ vựng {learned}/{total}", { learned: learnedWords, total: totalWords })}</span>
          </div>
        </div>
      </header>

      {!progress.welcomed ? (
        <button
          type="button"
          className="relative z-10 mx-auto mt-1 block w-[calc(100%-2rem)] max-w-[390px] rounded-2xl border border-white/25 bg-white/14 px-3.5 py-2.5 text-left text-xs leading-5 font-bold text-white shadow-sm backdrop-blur-md"
          onClick={dismissWelcome}
        >
          <b>{text("Tiểu Long:")}</b>{" "}
          {text(XU_UNLOCK ? "Đi theo đường học 3D. Học xong một bài rồi đổi xu mở bài sau." : "Đi theo đường học 3D. Làm xong một bài thì bài sau mở.")}
        </button>
      ) : null}

      {/* Standalone single-level 3D S-curve journey */}
      <main className="relative z-10 pb-28">
        <section
          key={mapLevel}
          data-level-section={mapLevel}
          className="relative mx-auto w-[390px] max-w-full pt-1"
        >
          <div ref={mapRef} className="lesson-map relative mx-auto w-[390px] max-w-full" style={{ height: mapHeight }}>
            <Ribbon3D spots={placed} height={mapHeight} theme={theme} levelNo={mapLevel} />
            {placed.map((spot, idx) => (
              <MapNode3D
                key={spot.node.topic.slug}
                spot={spot}
                state={states[idx]}
                ratio={topicProgress(progress, spot.node.topic)}
                theme={theme}
                featured={idx === currentIdx}
                onLocked={() => setNotice(text("Học xong bài trước để mở"))}
              />
            ))}
            {/* Level trophy at the far (top) end of the selected level's road */}
            <div
              className={`absolute -translate-x-1/2 text-center ${allDone ? "" : "opacity-80"}`}
              style={{ top: trophyTop, left: trophySpot?.x ?? 120 }}
              data-level-trophy
            >
              <div
                className={`mx-auto grid h-14 w-14 place-items-center rounded-full text-2xl shadow-lg ${
                  allDone ? "bg-gold" : "border border-white/30 bg-white/15 backdrop-blur-xs"
                }`}
              >
                🏆
              </div>
              <p className="mx-auto mt-1 max-w-[200px] text-[11px] leading-tight font-extrabold text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]">
                {allDone ? text("Cúp cấp {level}", { level: mapLevel }) : text("Hết bài sẽ nhận cúp")}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Right floating glassy buttons: Nhiệm vụ (top-right) & Ôn tập (mid-right, clear of active node & MỞ) */}
      <aside
        data-home-rail
        className="pointer-events-none fixed top-[max(15.6rem,calc(env(safe-area-inset-top)+14.8rem))] right-[max(4px,calc((100vw-430px)/2+4px))] z-20 flex flex-col items-center gap-5 min-[900px]:right-[max(8px,calc((100vw-220px-min(920px,100vw-280px))/2+6px))]"
      >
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
    <Link href={href} className="pointer-events-auto grid w-[58px] justify-items-center text-center active:scale-95">
      <span className="grid h-12 w-12 place-items-center rounded-[16px] border border-white/28 bg-black/26 shadow-[0_10px_22px_rgba(0,0,0,0.30),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-md">
        {icon}
      </span>
      <span className="mt-1 text-[11px] font-extrabold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]">
        {label}
      </span>
    </Link>
  );
}

type Placed3D = { node: MapNode; x: number; y: number; discW: number };

/** Foreground focus zone: the active lesson sits ~70% down the viewport (bottom foreground). */
const FOCUS_RATIO = 0.7;
const STEP_Y = 172;
const STEP_Y_CURRENT = 206;
/** v43: y of the LAST topic (top of the road); leaves room for the trophy badge + label above it. */
const TOP_START_Y = 214;
/** Distance from the top-most node's top up to the trophy block top. */
const TROPHY_LIFT = 196;
/** v43: graceful S-curve rhythm across the 390-wide map (x of island centres). */
const CURVE_LEFT = 94;
const CURVE_RIGHT = 226;
const CURVE_RHYTHM = [0, 0.3, 0.78, 1, 0.78, 0.3] as const;
/** Islands whose centre is at/right of this x carry their topic label on the LEFT side. */
const LABEL_FLIP_X = 160;
/** Right edge (map coords) that right-side labels must stay within, clear of the floating rail. */
const LABEL_RIGHT_LIMIT = 322;

/**
 * Bottom-to-top 3D journey (approved v39-3d-l1-smooth mockup): the FIRST topic of the level stands at the
 * BOTTOM foreground, later topics wind UPWARD into the distance. Graceful wide S-curve swinging between
 * left-center and center (x ~ 80..172). Generous spacing keeps neighbouring platforms from overlapping.
 */
function placeNodes3D(nodes: MapNode[], currentIdx: number): Placed3D[] {
  const n = nodes.length;
  const ys = new Array<number>(n).fill(0);
  // Lay out from the far end (last topic, top) downward to the first topic (bottom foreground).
  let y = TOP_START_Y;
  for (let i = n - 1; i >= 0; i--) {
    ys[i] = y;
    y += i === currentIdx ? STEP_Y_CURRENT : STEP_Y;
  }
  return nodes.map((node, i) => {
    const isCurrent = i === currentIdx;
    // v43: wide, graceful S-curve weaving left -> centre-left -> centre-right -> right -> centre-right -> centre-left.
    const t = CURVE_RHYTHM[i % CURVE_RHYTHM.length];
    const x = Math.round(CURVE_LEFT + (CURVE_RIGHT - CURVE_LEFT) * t);
    const discW = isCurrent ? 154 : 126;
    return { node, x, y: ys[i], discW };
  });
}

function mapZoom(map: HTMLElement) {
  const z = Number.parseFloat(getComputedStyle(map).zoom || "1");
  return Number.isFinite(z) && z > 0 ? z : 1;
}

/**
 * v43 depth-perspective scale for a node whose centre is `vy` px down the viewport, focus zone at `focus`.
 * Foreground (>= focus): big 1.15. Above the focus (farther away): clearly shrinking
 * 1.15 -> ~1.0 -> ~0.86 -> ~0.72 -> 0.60 toward the top of the viewport, with a soft opacity falloff.
 */
export function depthScaleFor(vy: number, focus: number, vh: number) {
  const NEAR = 1.15;
  const FAR = 0.6;
  const d = focus - vy; // > 0 when the node is above the foreground focus zone (farther away)
  if (d <= 24) {
    // In (or below) the foreground focus zone: big.
    if (d >= -40) return { scale: NEAR, opacity: 1, depth: 0 };
    // Below the focus zone: stay big, easing only a hair as it leaves under the bottom bar.
    const below = (-d - 40) / Math.max(1, vh - focus);
    return { scale: NEAR - 0.04 * Math.min(1, below), opacity: 1, depth: 0 };
  }
  const t = Math.min(1, (d - 24) / Math.max(1, focus - vh * 0.04 - 24));
  const eased = Math.pow(t, 0.82);
  const scale = NEAR - (NEAR - FAR) * eased;
  const opacity = 1 - 0.22 * eased;
  return { scale, opacity, depth: t };
}

/** Writes transform/opacity straight to each node element (GPU composited, no React render). */
function applyDepthPerspective(map: HTMLElement) {
  const vh = window.innerHeight;
  const focus = vh * FOCUS_RATIO;
  const zoom = mapZoom(map);
  const mapTop = map.getBoundingClientRect().top;
  const els = map.querySelectorAll<HTMLElement>("[data-depth-node]");
  els.forEach((el) => {
    const vy = mapTop + Number(el.dataset.depthY ?? 0) * zoom;
    const { scale, opacity } = depthScaleFor(vy, focus, vh);
    el.style.transform = `scale(${scale.toFixed(4)}) translate3d(0, 0, 0)`;
    el.style.opacity = opacity.toFixed(3);
    el.style.zIndex = String(10 + Math.round(scale * 20));
  });
}

/** Catmull-Rom smooth spline sampler matching template.html */
function catmullRom(pts: Array<[number, number]>, stepsPerSeg: number): Array<[number, number]> {
  if (pts.length < 2) return pts;
  const out: Array<[number, number]> = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < stepsPerSeg; j++) {
      const t = j / stepsPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function smoothQuadraticPath(pts: Array<[number, number]>): string {
  if (!pts.length) return "";
  let s = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    s += ` Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const e = pts[pts.length - 1];
  return `${s} L${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
}

/**
 * Glossy 3D Catmull-Rom S-curve SVG ribbon (matching approved v39 smooth-v2 template.html):
 * deep cast shadow, extruded 3D side bevel, luminous gradient fill, cross specular sheen,
 * center light streak, crisp lit left/right rims, and soft top fade behind the first node.
 */
function Ribbon3D({ spots, height, theme, levelNo }: { spots: Placed3D[]; height: number; theme: LevelTheme; levelNo: number }) {
  const { poly, leftD, rightD, specD, yTop } = useMemo(() => {
    if (spots.length === 0) return { poly: "", leftD: "", rightD: "", specD: "", yTop: 0 };
    // Spots are in course order (first topic at the BOTTOM); draw the ribbon from the far top end downward.
    const ordered = [...spots].sort((a, b) => a.y - b.y);
    const first = ordered[0];
    const last = ordered[ordered.length - 1];
    const ctrl: Array<[number, number]> = [
      [first.x + 4, Math.max(6, first.y - 118)],
      ...ordered.map((s): [number, number] => [s.x, s.y + Math.round(s.discW * 0.14)]),
      [last.x + 4, Math.min(height - 8, last.y + 150)],
    ];

    const center = catmullRom(ctrl, 14);
    const L: Array<[number, number]> = [];
    const R: Array<[number, number]> = [];
    const Spec: Array<[number, number]> = [];

    for (let i = 0; i < center.length; i++) {
      const a = center[Math.max(0, i - 1)];
      const b = center[Math.min(center.length - 1, i + 1)];
      const tx = b[0] - a[0];
      const ty = b[1] - a[1];
      const len = Math.hypot(tx, ty) || 1;
      const nx = -ty / len;
      const ny = tx / len;
      // Perspective taper: narrow ribbon in the far distance (top), lush wide ribbon in the foreground (bottom)
      const progressT = i / Math.max(1, center.length - 1);
      const halfW = 13 + 24 * Math.pow(progressT, 0.9);
      const k = 1 / Math.max(Math.abs(nx), 0.62);
      L.push([center[i][0] + nx * halfW * k, center[i][1] + ny * halfW * 0.22]);
      R.push([center[i][0] - nx * halfW * k, center[i][1] - ny * halfW * 0.22]);
      Spec.push([center[i][0] + nx * halfW * 0.34, center[i][1] + ny * halfW * 0.08]);
    }

    const sL = smoothQuadraticPath(L);
    const sR = smoothQuadraticPath(R);
    const sRRev = smoothQuadraticPath([...R].reverse()).replace(/^M/, "L");
    const closed = `${sL} ${sRRev} Z`;
    const sSpec = smoothQuadraticPath(Spec);
    return { poly: closed, leftD: sL, rightD: sR, specD: sSpec, yTop: ctrl[0][1] };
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
        <linearGradient id={`${uid}-fill`} gradientUnits="userSpaceOnUse" x1="0" y1={yTop} x2="0" y2={height}>
          <stop offset="0" stopColor={theme.ribbonTop} stopOpacity="0.88" />
          <stop offset="0.52" stopColor={theme.ribbonMid} stopOpacity="0.90" />
          <stop offset="1" stopColor={theme.ribbonBottom} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${uid}-side`} gradientUnits="userSpaceOnUse" x1="0" y1={yTop} x2="0" y2={height}>
          <stop offset="0" stopColor={theme.ribbonSideTop} />
          <stop offset="1" stopColor={theme.ribbonSideBottom} />
        </linearGradient>
        <linearGradient id={`${uid}-cross`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.50" />
          <stop offset="0.24" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.56" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.84" stopColor="#000" stopOpacity="0.10" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${uid}-fade`} gradientUnits="userSpaceOnUse" x1="0" y1={yTop + 88} x2="0" y2={yTop}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`${uid}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="390" height={height}>
          <rect x="0" y="0" width="390" height={height} fill={`url(#${uid}-fade)`} />
        </mask>
      </defs>
      <g mask={`url(#${uid}-mask)`}>
        {/* Soft luminous outer halo (lightweight stroke, no heavy feGaussianBlur for 60fps Safari) */}
        <path d={poly} fill="none" stroke={theme.ribbonGlow} strokeOpacity="0.22" strokeWidth="18" />
        {/* Deep cast shadow */}
        <path d={poly} fill={theme.ribbonDeep} opacity="0.48" transform="translate(0 12)" />
        {/* Extruded 3D side bevel */}
        <path d={poly} fill={`url(#${uid}-side)`} transform="translate(0 7)" />
        {/* Glossy ribbon body + cross light */}
        <path d={poly} fill={`url(#${uid}-fill)`} />
        <path d={poly} fill={`url(#${uid}-cross)`} />
        {/* Center specular highlight */}
        <path d={specD} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="5.5" strokeLinecap="round" />
        <path d={specD} fill="none" stroke="#fff" strokeOpacity="0.72" strokeWidth="1.8" strokeLinecap="round" />
        {/* Lit bevel rims */}
        <path d={leftD} fill="none" stroke={theme.ribbonEdge} strokeOpacity="0.92" strokeWidth="2.8" strokeLinecap="round" />
        <path d={rightD} fill="none" stroke={theme.ribbonEdge} strokeOpacity="0.76" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function MapNode3D({
  spot,
  state,
  ratio,
  theme,
  featured,
  onLocked,
}: {
  spot: Placed3D;
  state: NodeVisual;
  ratio: number;
  theme: LevelTheme;
  /** The one lesson the learner is on (gets the big platform, the MỞ button and id node-current). */
  featured: boolean;
  onLocked: () => void;
}) {
  const text = useText();
  const { progress } = useLearning();
  const { node, discW } = spot;
  const title = text(node.topic.titles ?? node.topic.title);
  // Preview unlock-all marks every open topic "current"; only the featured one is styled as the active lesson.
  const isCurrent = state === "current" && featured;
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

  const discH = Math.round(discW * 0.30);
  const sideDepth = Math.round(discH * 0.30);
  const imgSize = isCurrent ? 124 : 98;

  const discVisual = (
    <div className="relative" style={{ width: discW, height: discH + sideDepth }}>
      {/* Soft cast shadow on road */}
      <span
        className="pointer-events-none absolute -inset-x-2.5 top-[42%] h-[115%] rounded-full"
        style={{ background: `radial-gradient(ellipse, ${theme.discShadow} 0%, rgba(0,0,0,0) 70%)` }}
        aria-hidden
      />
      {/* 3D extruded ceramic disc side */}
      <span
        className="pointer-events-none absolute inset-x-0 rounded-full"
        style={{
          top: sideDepth,
          height: discH,
          background: `linear-gradient(180deg, ${theme.discSide} 0%, ${theme.discSide2} 100%)`,
          boxShadow: `0 ${Math.round(sideDepth * 0.6)}px ${Math.round(sideDepth * 1.6)}px ${theme.discShadow}`,
        }}
        aria-hidden
      />
      {/* Glossy ceramic disc top face */}
      <span
        className="pointer-events-none absolute inset-x-0 top-0 rounded-full"
        style={{
          height: discH,
          background: `radial-gradient(75% 65% at 38% 28%, ${theme.discTop} 0%, ${theme.discMid} 54%, ${theme.discBottom} 100%)`,
          boxShadow: `inset 0 2px 3px ${theme.discRim}, inset 0 -2px 5px rgba(0,0,0,0.22), 0 0 ${isCurrent ? 22 : 12}px ${theme.discGlow}`,
        }}
        aria-hidden
      />
      {/* Crisp 3D illustration floating on the ceramic disc */}
      <img
        src={iconSrc}
        alt=""
        width={imgSize}
        height={imgSize}
        decoding="async"
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 object-contain transition-transform duration-200 ${
          isCurrent ? "scale-105" : isLocked ? "opacity-92" : ""
        }`}
        style={{
          width: imgSize,
          height: imgSize,
          bottom: Math.round(discH * 0.44),
          filter: "drop-shadow(0 12px 14px rgba(0,0,0,0.34))",
        }}
      />
    </div>
  );

  const discLeft = Math.round(spot.x - discW / 2);
  const discRight = discLeft + discW;
  // Label sits beside the platform; if the S-curve swings right, move the label to the left side so it
  // never runs into the right floating Nhiem vu / On tap buttons (which start around x = 312).
  // v43: on the S-curve, islands on the right half carry their label on the LEFT so the label never runs
  // into the right floating Nhiem vu / On tap rail (or off the right edge); left-half islands keep it on the right.
  const labelOnLeft = spot.x >= LABEL_FLIP_X;
  const labelLeft = labelOnLeft ? 4 : discRight + 12;
  const labelWidth = labelOnLeft
    ? Math.max(90, discLeft - 12 - 4)
    : Math.max(96, LABEL_RIGHT_LIMIT - labelLeft);
  const depthY = spot.y + Math.round((discH + sideDepth) * 0.55);

  return (
    <div
      id={isCurrent ? "node-current" : undefined}
      data-node-slug={node.topic.slug}
      data-node-state={state}
      data-depth-node
      data-depth-y={depthY}
      className="absolute inset-x-0"
      style={{
        top: spot.y,
        transformOrigin: `${spot.x}px ${depthY - spot.y}px`,
        willChange: "transform, opacity",
        backfaceVisibility: "hidden",
      }}
    >
      {/* Left-side 3D ceramic platform + studio 3D object */}
      <div className="absolute" style={{ left: discLeft, top: 0 }}>
        {state === "locked" ? (
          <button
            type="button"
            onClick={onLocked}
            aria-label={label}
            className="block active:scale-95"
          >
            {discVisual}
          </button>
        ) : (
          <Link href={href} aria-label={label} className="block active:scale-95">
            {discVisual}
          </Link>
        )}
      </div>

      {/* Right-side topic title, status icon, progress bar & MỞ button */}
      <div
        className={`absolute ${labelOnLeft ? "text-right" : ""}`}
        data-label-side={labelOnLeft ? "left" : "right"}
        style={{
          left: labelLeft,
          top: isCurrent ? -28 : -8,
          width: labelWidth,
        }}
      >
        {/* inner wrapper keeps the icon+title row aligned to the platform side */}
        <div className={`flex items-start gap-1.5 ${labelOnLeft ? "flex-row-reverse" : ""}`}>
          {isDone ? (
            <span className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-emerald-400 text-[#053520] shadow-xs">
              <Check className="h-3 w-3" strokeWidth={3.2} />
            </span>
          ) : isCurrent ? (
            <span className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[#f6c53a] text-[11px] leading-none shadow-xs" aria-hidden>
              😊
            </span>
          ) : state === "current" ? (
            <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-white/70" aria-hidden />
          ) : (
            <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-white/75" strokeWidth={2.5} aria-hidden />
          )}
          <span
            className={`leading-[1.2] font-black text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.34)] ${
              isCurrent ? "text-[16px]" : "text-[14px] text-white/95"
            }`}
          >
            {title}
          </span>
        </div>

        {/* 6-step progress bar */}
        <div className={`mt-1.5 flex items-center gap-2 ${labelOnLeft ? "justify-end" : ""}`}>
          <div className="h-[7px] w-[86px] overflow-hidden rounded-full bg-white/22 shadow-[inset_0_1px_2px_rgba(0,0,0,0.28)]">
            <div
              className="h-full rounded-full transition-[width] duration-300"
              style={{
                width: `${Math.max(isDone ? 100 : stepsDone > 0 ? Math.round((stepsDone / 6) * 100) : 0, 0)}%`,
                backgroundColor: theme.barFill,
              }}
            />
          </div>
          <span className="shrink-0 text-[11px] font-extrabold text-white/85 tabular-nums">
            {isDone ? "6/6" : `${stepsDone}/6`}
          </span>
        </div>

        {/* Sub-notes for coming-soon, xu unlock, or premium gate */}
        {soon ? (
          <p className="mt-1 text-[11px] font-extrabold text-white/75">{text("Sắp có")}</p>
        ) : price > 0 ? (
          <p className="mt-1 text-[11px] font-extrabold text-[#ffe48a]">{text("Mở bằng {n} xu", { n: price })}</p>
        ) : XU_UNLOCK && state === "premium" && courseOrder(node.topic.slug) === Math.max(FREE_COURSE_TOPICS, reviewOpenCount()) ? (
          <p className="mt-1 text-[11px] font-extrabold text-[#ffe48a]">👑 {text("Mở bằng gói học")}</p>
        ) : null}

        {/* Prominent 3D extruded MỞ button on the active/current node */}
        {isCurrent && !soon ? (
          <Link
            href={href}
            data-open-current
            className="mt-2.5 inline-flex h-10 min-w-[120px] items-center justify-center rounded-2xl px-6 text-[14px] font-black tracking-[0.06em] text-white active:translate-y-0.5"
            style={{
              background: `linear-gradient(180deg, ${theme.ctaA} 0%, ${theme.ctaB} 100%)`,
              boxShadow: `0 4px 0 ${theme.ctaSide}, 0 10px 20px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.45)`,
            }}
          >
            {text("MỞ")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
