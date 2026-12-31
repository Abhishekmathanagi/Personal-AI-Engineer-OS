"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

type AnimatedNumberProps = { value: number; format?: (value: number) => string };

/** Counts from the previous value to the new one. */
export function AnimatedNumber({ value, format = String }: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const show = (current: number) => {
      shown.current = current;
      if (ref.current) ref.current.textContent = format(Math.round(current));
    };
    const animation = animate(shown.current, value, {
      duration: reducedMotion ? 0 : 0.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: show,
      onComplete: () => show(value),
    });
    return () => animation.stop();
  }, [value, format, reducedMotion]);

  return <span ref={ref} className="tabular-nums" />;
}
