/**
 * The opening picture: one line that a Hindi word hangs from and an English word stands on.
 * The line and the colours run past the drawing to the edges of the window.
 */
export function HeroLine() {
  return (
    <>
      <svg
        viewBox="20 0 340 284"
        className="hero w-full max-w-[min(42rem,90svh)] overflow-visible lg:hidden"
        aria-hidden="true"
      >
        <rect x="-2000" y="178" width="4360" height="400" className="fill-sky" />
        <Line d="M-2000 60 H246 A101 101 0 0 1 246 262 H-2000" />
        <Words hindi={[20, 121]} gloss={[24, 160]} english={[20, 256]} />
      </svg>
      <svg
        viewBox="0 6 1080 296"
        className="hidden w-full overflow-visible lg:block"
        aria-hidden="true"
      >
        <Line d="M-2000 74 H440 C590 74 500 273 640 273 H3200" />
        <g transform="translate(-20 -44) scale(1.94)">
          <Words hindi={[10, 121]} gloss={[16, 166]} english={[0, 0]} only="hindi" />
        </g>
        <g transform="translate(610 -236) scale(1.94)">
          <Words hindi={[0, 0]} gloss={[0, 0]} english={[10, 256]} only="english" />
        </g>
      </svg>
    </>
  );
}

function Line({ d }: { d: string }) {
  return (
    <path
      d={d}
      pathLength="1"
      fill="none"
      strokeWidth="11.5"
      vectorEffect="none"
      className="draw stroke-ink max-lg:[stroke-width:11.5] lg:[stroke-width:22]"
    />
  );
}

type Point = [x: number, y: number];
type WordsProps = { hindi: Point; gloss: Point; english: Point; only?: "hindi" | "english" };

function Words({ hindi, gloss, english, only }: WordsProps) {
  return (
    <>
      {only !== "english" && (
        <g className="arrive [--from:-10px] [animation-delay:350ms]">
          <text x={hindi[0]} y={hindi[1]} lang="hi" fontSize="104" fontWeight="700" fill="#2a1036">
            सोचिए
          </text>
          <text x={gloss[0]} y={gloss[1]} fontSize="17" fontWeight="600" fill="#2a1036">
            think it
          </text>
        </g>
      )}
      {only !== "hindi" && (
        <text
          x={english[0]}
          y={english[1]}
          fontSize="104"
          fontWeight="700"
          fill="#2a1036"
          className="arrive [animation-delay:1000ms]"
        >
          say it
        </text>
      )}
    </>
  );
}
