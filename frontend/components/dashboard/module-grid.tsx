"use client";

import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { smooth } from "@/lib/motion";
import { NAV_ITEMS } from "@/lib/navigation";

const MODULES = NAV_ITEMS.filter(({ href }) => href !== "/dashboard" && href !== "/settings");

export function ModuleGrid() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {MODULES.map(({ href, title, description, icon: Icon, phase }) => (
        <motion.li key={href} whileHover={{ y: -3 }} whileTap={{ scale: 0.985 }} transition={smooth}>
          <Link
            href={href}
            className="group flex h-full flex-col rounded-xl border bg-card p-5 transition-[border-color,box-shadow] duration-200 outline-none hover:border-primary/50 hover:shadow-[0_8px_32px_-12px_var(--primary)] focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center justify-between">
              <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-brand">
                <Icon aria-hidden className="size-4" />
              </span>
              <ArrowUpRight
                aria-hidden
                className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
              />
            </span>
            <span className="mt-4 text-sm font-medium">{title}</span>
            <span className="mt-1 text-sm text-pretty text-muted-foreground">{description}</span>
            <span className="mt-auto pt-4 text-xs text-muted-foreground tabular-nums">
              Arrives in phase {phase}
            </span>
          </Link>
        </motion.li>
      ))}
    </ul>
  );
}
