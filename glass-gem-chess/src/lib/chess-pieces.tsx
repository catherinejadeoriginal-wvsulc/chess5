import type { JSX } from "react";

type PieceType = "k" | "q" | "r" | "b" | "n" | "p";
type Color = "w" | "b";

// Glass + 16-bit influenced piece SVGs. Each piece uses gradients/filters via
// CSS vars (--glass-base, --glass-tint) so themes flow through.
function GlassDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--glass-base)" stopOpacity="0.95" />
        <stop offset="55%" stopColor="var(--glass-tint)" stopOpacity="0.55" />
        <stop offset="100%" stopColor="var(--glass-base)" stopOpacity="0.9" />
      </linearGradient>
      <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="white" stopOpacity="0.85" />
        <stop offset="60%" stopColor="white" stopOpacity="0.15" />
        <stop offset="100%" stopColor="white" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="50%" cy="40%" r="50%">
        <stop offset="0%" stopColor="white" stopOpacity="0.7" />
        <stop offset="100%" stopColor="white" stopOpacity="0" />
      </radialGradient>
      <filter id={`${id}-inner`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="0.6" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>
  );
}

interface PieceProps {
  type: PieceType;
  color: Color;
}

const W = 64;
const H = 64;

function bodyProps(id: string) {
  return {
    fill: `url(#${id}-body)`,
    stroke: "rgba(0,0,0,0.55)",
    strokeWidth: 1.4,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };
}

function Shine({ id, d }: { id: string; d: string }) {
  return <path d={d} fill={`url(#${id}-shine)`} opacity={0.7} />;
}

function Pawn({ id }: { id: string }) {
  return (
    <>
      <GlassDefs id={id} />
      {/* base */}
      <ellipse cx="32" cy="56" rx="18" ry="4" fill="rgba(0,0,0,0.35)" />
      <path
        d="M22 54 L42 54 L40 48 L38 44 L36 40 Q40 36 40 31 Q40 24 32 24 Q24 24 24 31 Q24 36 28 40 L26 44 L24 48 Z"
        {...bodyProps(id)}
      />
      <circle cx="32" cy="22" r="7" {...bodyProps(id)} />
      <circle cx="32" cy="22" r="5" fill={`url(#${id}-glow)`} />
      <Shine id={id} d="M28 18 Q32 14 36 18 Q34 22 28 22 Z" />
      <Shine id={id} d="M27 32 Q30 30 30 40 Q28 42 26 40 Z" />
    </>
  );
}

function Rook({ id }: { id: string }) {
  return (
    <>
      <GlassDefs id={id} />
      <ellipse cx="32" cy="56" rx="20" ry="4" fill="rgba(0,0,0,0.35)" />
      <path
        d="M18 54 L46 54 L44 50 L42 46 L40 22 L44 22 L44 14 L38 14 L38 18 L34 18 L34 14 L30 14 L30 18 L26 18 L26 14 L20 14 L20 22 L24 22 L22 46 L20 50 Z"
        {...bodyProps(id)}
      />
      <rect x="22" y="46" width="20" height="3" fill="rgba(0,0,0,0.25)" />
      <Shine id={id} d="M22 22 Q24 30 24 44 Q22 46 21 44 Z" />
      <Shine id={id} d="M28 16 L36 16 L36 18 L28 18 Z" />
    </>
  );
}

function Knight({ id }: { id: string }) {
  return (
    <>
      <GlassDefs id={id} />
      <ellipse cx="32" cy="56" rx="20" ry="4" fill="rgba(0,0,0,0.35)" />
      <path
        d="M16 54 L48 54 L46 48 L44 42 Q48 36 46 28 Q44 18 34 12 Q30 10 26 12 Q24 16 26 20 L20 22 Q16 26 18 30 L24 30 L22 36 Q20 40 22 44 L18 48 Z"
        {...bodyProps(id)}
      />
      {/* eye */}
      <circle cx="34" cy="22" r="1.6" fill="rgba(0,0,0,0.8)" />
      {/* mane line */}
      <path d="M38 14 Q42 22 42 30" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="1.3" />
      <Shine id={id} d="M28 18 Q26 14 32 12 Q34 16 30 20 Z" />
      <Shine id={id} d="M22 28 Q22 38 24 44 Q22 46 20 44 Z" />
    </>
  );
}

function Bishop({ id }: { id: string }) {
  return (
    <>
      <GlassDefs id={id} />
      <ellipse cx="32" cy="56" rx="18" ry="4" fill="rgba(0,0,0,0.35)" />
      <path
        d="M22 54 L42 54 L40 48 L40 44 L36 42 L38 38 Q42 32 40 24 Q38 16 32 12 Q26 16 24 24 Q22 32 26 38 L28 42 L24 44 L24 48 Z"
        {...bodyProps(id)}
      />
      <path d="M30 28 L34 28 L34 36 L30 36 Z" fill="rgba(0,0,0,0.4)" />
      <circle cx="32" cy="11" r="2.4" {...bodyProps(id)} />
      <Shine id={id} d="M26 22 Q24 32 28 40 Q26 42 25 40 Q22 32 25 22 Z" />
    </>
  );
}

function Queen({ id }: { id: string }) {
  return (
    <>
      <GlassDefs id={id} />
      <ellipse cx="32" cy="58" rx="22" ry="4" fill="rgba(0,0,0,0.35)" />
      <path
        d="M14 56 L50 56 L48 50 L46 44 L42 26 L46 22 L42 22 L40 14 L34 22 L32 12 L30 22 L24 14 L22 22 L18 22 L22 26 L18 44 L16 50 Z"
        {...bodyProps(id)}
      />
      {/* crown jewels */}
      <circle cx="22" cy="14" r="2" fill="var(--glass-tint)" stroke="rgba(0,0,0,0.5)" strokeWidth="0.8" />
      <circle cx="32" cy="11" r="2.2" fill="var(--glass-tint)" stroke="rgba(0,0,0,0.5)" strokeWidth="0.8" />
      <circle cx="42" cy="14" r="2" fill="var(--glass-tint)" stroke="rgba(0,0,0,0.5)" strokeWidth="0.8" />
      <rect x="20" y="46" width="24" height="3" fill="rgba(0,0,0,0.3)" />
      <Shine id={id} d="M22 26 Q20 38 22 50 Q20 52 18 50 Q18 38 20 26 Z" />
    </>
  );
}

function King({ id }: { id: string }) {
  return (
    <>
      <GlassDefs id={id} />
      <ellipse cx="32" cy="58" rx="22" ry="4" fill="rgba(0,0,0,0.35)" />
      {/* cross */}
      <rect x="30" y="4" width="4" height="10" fill="var(--glass-base)" stroke="rgba(0,0,0,0.6)" strokeWidth="0.8" />
      <rect x="26" y="7" width="12" height="4" fill="var(--glass-base)" stroke="rgba(0,0,0,0.6)" strokeWidth="0.8" />
      <path
        d="M14 56 L50 56 L48 50 L46 44 L44 30 Q48 26 46 22 Q42 18 38 22 L34 18 L34 14 L30 14 L30 18 L26 22 Q22 18 18 22 Q16 26 20 30 L18 44 L16 50 Z"
        {...bodyProps(id)}
      />
      <circle cx="32" cy="26" r="3" fill="var(--glass-tint)" stroke="rgba(0,0,0,0.5)" strokeWidth="0.8" />
      <rect x="20" y="46" width="24" height="3" fill="rgba(0,0,0,0.3)" />
      <Shine id={id} d="M22 30 Q20 40 22 50 Q20 52 18 50 Q18 40 20 30 Z" />
    </>
  );
}

export function ChessPieceSvg({ type, color }: PieceProps) {
  const id = `${color}${type}`;
  const colorClass = color === "w" ? "glass-white" : "glass-black";
  const map: Record<PieceType, JSX.Element> = {
    p: <Pawn id={id} />,
    r: <Rook id={id} />,
    n: <Knight id={id} />,
    b: <Bishop id={id} />,
    q: <Queen id={id} />,
    k: <King id={id} />,
  };
  return (
    <div className={`piece ${colorClass}`}>
      <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
        {map[type]}
      </svg>
    </div>
  );
}
