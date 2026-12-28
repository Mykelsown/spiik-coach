import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

/** One screen, one job. The heading takes focus so screen readers announce the change. */
export function Title({ children }: { children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <h1 ref={heading} tabIndex={-1} className="title">
      {children}
    </h1>
  );
}

/** One column on phones and tablets, two on a laptop. */
export function Split({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-8 lg:grid lg:flex-none lg:grid-cols-2 lg:gap-16 lg:pt-10 lg:pb-16">
      <div className="column flex flex-col gap-4">{left}</div>
      <div className="column flex flex-1 flex-col gap-6">{right}</div>
    </div>
  );
}

export function MainButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className="main-button" />;
}

export function QuietButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="min-h-11 self-start py-2 font-semibold underline decoration-2 underline-offset-[6px] hover:decoration-4"
    />
  );
}

/** Keeps the main button at the bottom of the screen, near the thumb. */
export function Actions({ children }: { children: ReactNode }) {
  return <div className="actions">{children}</div>;
}
