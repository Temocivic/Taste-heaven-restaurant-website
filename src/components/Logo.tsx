import { motion } from 'framer-motion';
import { BRAND } from '../lib/config';

/* A custom high-contrast wordmark, drawn for TASTE HEAVEN on a 100-unit cap height. */
const bar = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const GLYPHS: Record<string, [number, string]> = {
  T: [76, bar(2, 0, 72, 4.5) + bar(2, 0, 3, 25) + bar(71, 0, 3, 25) + bar(31.5, 0, 13, 100) + bar(23, 96.5, 30, 3.5)],
  A: [86, 'M37 0H49L79 100H64Z' + 'M41 6L44 12L15 100H11Z' + bar(23, 65, 34, 3.5) + bar(1, 96.5, 24, 3.5) + bar(56, 96.5, 30, 3.5)],
  S: [62, 'M52 2L55 -1V32H52C49 14 42 3 31 3C21 3 15 10 15 19C15 28 22 33 34 39C50 47 59 56 59 72C59 89 47 101 31 101C22 101 16 97 12 95L9 101H7V67H10C13 85 21 97.5 32 97.5C42 97.5 48 91 48 81C48 72 41 67 28 60C12 52 5 43 5 28C5 11 17 -1 31 -1C40 -1 45 2 49 5Z'],
  E: [70, bar(8, 0, 13, 100) + bar(0, 0, 66, 3.5) + bar(0, 96.5, 68, 3.5) + bar(63, 0, 3, 24) + bar(65, 74, 3, 26) + bar(21, 48, 27, 3.5) + bar(45, 35, 3, 30)],
  H: [86, bar(8, 0, 13, 100) + bar(65, 0, 13, 100) + bar(21, 48, 44, 3.5) + [0, 57].map((x) => bar(x, 0, 29, 3.5) + bar(x, 96.5, 29, 3.5)).join('')],
  V: [86, 'M7 0H22L47 100H41Z' + 'M74 0H78L45 100H41Z' + bar(0, 0, 30, 3.5) + bar(65, 0, 21, 3.5)],
  N: [86, bar(9, 0, 4, 100) + bar(73, 0, 4, 100) + 'M9 0H25L77 100H62Z' + bar(0, 0, 13, 3.5) + bar(0, 96.5, 22, 3.5) + bar(64, 0, 22, 3.5)],
};

function layout(word: string, gap: number) {
  let x = 0;
  const letters = [...word].map((c) => {
    if (c === ' ') { x += 44; return null; }
    const [w, d] = GLYPHS[c]; const at = x; x += w + gap; return { d, at };
  });
  return { letters: letters.filter(Boolean) as { d: string; at: number }[], width: x - gap };
}

export function Wordmark({ className, animate = false, stacked = false }: { className?: string; animate?: boolean; stacked?: boolean }) {
  const lines = (stacked ? BRAND.name.split(' ') : [BRAND.name]).map((w) => layout(w, 16));
  const width = Math.max(...lines.map((l) => l.width));
  let i = 0;
  return (
    <svg viewBox={`0 -2 ${width} ${lines.length * 130 - 26}`} className={className} role="img" aria-label={BRAND.name} fill="currentColor">
      {lines.map((line, row) => (
        <g key={row} transform={`translate(${(width - line.width) / 2} ${row * 130})`}>
          {line.letters.map((l) => {
            const n = i++;
            return (
              <g key={n} transform={`translate(${l.at} 0)`}>
                <motion.path d={l.d} initial={animate ? { opacity: 0, y: 26 } : false} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + n * 0.065, duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }} />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** The halo mark: a plate seen from above whose rim thickens into a halo, holding the T. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="currentColor">
      <path fillRule="evenodd" d="M32 1a31 31 0 1 1 0 62a31 31 0 1 1 0-62ZM32 7a27.5 27.5 0 1 0 0 55a27.5 27.5 0 1 0 0-55Z" />
      <g transform="translate(18.7 18) scale(.35)"><path d={GLYPHS.T[1]} /></g>
    </svg>
  );
}

export function Lockup() {
  return (
    <span className="flex items-center gap-3">
      <Mark className="h-9 w-9 shrink-0 text-gold" />
      <Wordmark className="h-3.5 w-auto text-ivory sm:h-4" />
    </span>
  );
}
