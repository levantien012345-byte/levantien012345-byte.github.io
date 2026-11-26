import { cn } from "@/lib/utils";

export function Mascot({
  mood = "happy",
  className,
}: {
  mood?: "happy" | "cheer" | "think";
  className?: string;
}) {
  const smile = mood === "think" ? "M22 40 Q32 38 42 40" : "M20 38 Q32 48 44 38";
  return (
    <svg viewBox="0 0 64 64" className={cn("h-16 w-16", className)} aria-hidden>
      <ellipse cx="12" cy="18" rx="5" ry="8" fill="#E23D2B" transform="rotate(-25 12 18)" />
      <ellipse cx="52" cy="18" rx="5" ry="8" fill="#E23D2B" transform="rotate(25 52 18)" />
      <circle cx="32" cy="34" r="22" fill="#F6C453" />
      <ellipse cx="32" cy="40" rx="12" ry="9" fill="#FFF6E4" />
      <circle cx="24" cy="32" r="3.2" fill="#2A1B14" />
      <circle cx="40" cy="32" r="3.2" fill="#2A1B14" />
      <circle cx="25.1" cy="30.8" r="1" fill="white" />
      <circle cx="41.1" cy="30.8" r="1" fill="white" />
      {mood === "think" ? <path d="M20 26 Q24 24 28 27" fill="none" stroke="#2A1B14" strokeWidth="1.6" strokeLinecap="round" /> : null}
      <circle cx="18" cy="38" r="2.4" fill="#F09A8E" />
      <circle cx="46" cy="38" r="2.4" fill="#F09A8E" />
      <path d={smile} fill="none" stroke="#2A1B14" strokeWidth="2" strokeLinecap="round" />
      <path d="M28 46 h8" stroke="#E23D2B" strokeWidth="2" strokeLinecap="round" />
      {mood === "cheer" ? (
        <>
          <path d="M8 28 Q4 18 14 16" fill="none" stroke="#F6C453" strokeWidth="4" strokeLinecap="round" />
          <path d="M56 28 Q60 18 50 16" fill="none" stroke="#F6C453" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : null}
    </svg>
  );
}
