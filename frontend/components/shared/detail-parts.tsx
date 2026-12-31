import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";

type DetailHeaderProps = {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle: React.ReactNode;
  actions: React.ReactNode;
};

export function DetailHeader({ backHref, backLabel, title, subtitle, actions }: DetailHeaderProps) {
  return (
    <div className="mb-6">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 rounded text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden className="size-3.5" />
        {backLabel}
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {subtitle}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </div>
    </div>
  );
}

/** Text people typed, with their line breaks kept. */
export function LongText({ text, empty }: { text: string; empty: string }) {
  return text ? (
    <p className="text-sm break-words whitespace-pre-wrap">{text}</p>
  ) : (
    <p className="text-sm text-muted-foreground">{empty}</p>
  );
}

export function WebLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="relative inline-flex max-w-full items-center gap-1 rounded text-sm text-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="truncate">{children}</span>
      <ExternalLink aria-hidden className="size-3 shrink-0" />
    </a>
  );
}

/** A list of things that happened, newest first. */
export function Timeline({ items }: { items: { text: string; when: string }[] }) {
  return (
    <ol className="grid gap-4 border-l pl-4 text-sm">
      {items.map(({ text, when }, index) => (
        <li key={index} className="relative">
          <span
            aria-hidden
            className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-primary ring-4 ring-card"
          />
          <p className="break-words">{text}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{when}</p>
        </li>
      ))}
    </ol>
  );
}

export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-500"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
