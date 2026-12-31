import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";

export type ThemeOption = { value: "dark" | "light" | "system"; label: string; icon: LucideIcon };

export const THEME_OPTIONS: ThemeOption[] = [
  { value: "dark", label: "Dark", icon: Moon },
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
];
