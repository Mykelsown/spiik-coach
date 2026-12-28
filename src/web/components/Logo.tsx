/** The name written the Hindi way: its letters hang from one line, so the i's need no dots. */
export function Logo() {
  return (
    <svg viewBox="0 0 230 104" className="h-11 w-auto" role="img" aria-label="Spiik">
      <text
        x="7"
        y="76"
        fontSize="100"
        fontWeight="800"
        textLength="215"
        lengthAdjust="spacingAndGlyphs"
        className="fill-ink"
      >
        spıık
      </text>
      <rect x="0" y="16" width="230" height="12" className="fill-ink" />
    </svg>
  );
}
