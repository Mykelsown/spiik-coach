const COLUMNS = 48;

type Props = { levels: number[]; seconds: number; maxSeconds: number; hangs: boolean };

/**
 * The voice so far, drawn on the line. It fills from left to right as the time is used up.
 * Hindi hangs from the line and English stands on it, like the letters do.
 */
export function VoiceLine({ levels, seconds, maxSeconds, hangs }: Props) {
  const filled = Math.min(COLUMNS, Math.ceil((seconds / maxSeconds) * COLUMNS));
  const heights = Array.from({ length: COLUMNS }, (_, i) => {
    if (i >= filled) return 0;
    const from = Math.floor((i / filled) * levels.length);
    const to = Math.max(from + 1, Math.floor(((i + 1) / filled) * levels.length));
    return Math.max(0.05, ...levels.slice(from, to));
  });
  return (
    <div
      className={`flex h-14 gap-[2px] border-ink sm:h-24 sm:gap-1 ${hangs ? "items-start border-t-8" : "items-end border-b-8"}`}
      role="meter"
      aria-label="Microphone level"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((levels.at(-1) ?? 0) * 100)}
    >
      {heights.map((height, i) => (
        <span
          key={i}
          style={{ height: `${height * 100}%` }}
          className={`flex-1 bg-ink ${hangs ? "rounded-b-full" : "rounded-t-full"}`}
        />
      ))}
    </div>
  );
}

/** For the moments when Spiik is working. It shows no measurement, only that something is happening. */
export function MurmurLine({ hangs }: { hangs: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`bleed flex h-36 gap-1.5 border-ink sm:h-44 sm:gap-2.5 ${hangs ? "items-start border-t-[12px]" : "items-end border-b-[12px]"}`}
    >
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          style={{
            height: `${30 + 65 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))}%`,
            animationDelay: `${-((i * 137) % 1100)}ms`,
          }}
          className={`murmur flex-1 bg-ink ${hangs ? "origin-top rounded-b-full" : "origin-bottom rounded-t-full"}`}
        />
      ))}
    </div>
  );
}
