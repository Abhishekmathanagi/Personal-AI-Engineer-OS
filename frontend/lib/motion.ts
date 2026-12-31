import type { Transition } from "motion/react";

/** Shared timings, so every animation in the app feels the same. */
export const quick: Transition = { duration: 0.16, ease: [0.22, 1, 0.36, 1] };
export const smooth: Transition = { duration: 0.28, ease: [0.22, 1, 0.36, 1] };
export const indicator: Transition = { type: "spring", stiffness: 480, damping: 38 };
