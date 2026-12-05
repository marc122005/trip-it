"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type Props = {
  as?: "div" | "li";
  delay?: number;
  y?: number;
  className?: string;
  children: ReactNode;
};

/** Fade-and-rise on scroll. Renders plain markup when the user prefers reduced motion. */
export function Reveal({ as = "div", delay = 0, y = 24, className, children }: Props) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}
