import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

/** One screen, one job. The heading takes focus so screen readers announce the change. */
export function Screen({ title, children }: { title: ReactNode; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section className="flex flex-1 flex-col gap-6">
      <h1
        ref={heading}
        tabIndex={-1}
        className="text-[1.75rem] leading-tight font-bold text-balance"
      >
        {title}
      </h1>
      {children}
    </section>
  );
}

export function MainButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="min-h-14 w-full rounded-full bg-marigold px-6 py-3 text-lg font-bold text-ink transition-colors hover:bg-marigold-deep disabled:bg-line"
    />
  );
}

export function QuietButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="min-h-11 self-center px-3 py-2 font-semibold text-leaf underline underline-offset-4 hover:text-ink"
    />
  );
}

/** Keeps the main button at the bottom of the screen, near the thumb. */
export function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-auto flex flex-col gap-2 pt-4">{children}</div>;
}

/** Text in the speaker's language, always with its English beside it. */
export function Bilingual({ local, english }: { local: string; english: string }) {
  return (
    <div>
      <p lang="hi" className="text-xl leading-relaxed font-semibold">
        {local}
      </p>
      <p className="mt-1 text-muted">{english}</p>
    </div>
  );
}
