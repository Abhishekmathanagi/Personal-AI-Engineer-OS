"use client";

import { Check, Copy, Database, Lightbulb } from "lucide-react";
import { useRef, useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { Button } from "@/components/ui/button";

/** The two headings that keep facts and estimates apart. The prompt asks for these exact words. */
const HEADING_ICONS: Record<string, typeof Database> = {
  "From your data": Database,
  "My estimate": Lightbulb,
};

const components: Components = {
  h1: ({ children }) => <h3 className="text-base font-semibold">{children}</h3>,
  h2: ({ children }) => {
    const Icon = typeof children === "string" ? HEADING_ICONS[children.trim()] : undefined;
    return (
      <h3 className="mt-2 flex items-center gap-2 text-sm font-semibold first:mt-0">
        {Icon && <Icon aria-hidden className="size-4 text-brand" />}
        {children}
      </h3>
    );
  },
  h3: ({ children }) => <h4 className="mt-1 text-sm font-semibold">{children}</h4>,
  ul: ({ children }) => <ul className="grid list-disc gap-1.5 pl-5">{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="grid list-decimal gap-1.5 pl-5">
      {children}
    </ol>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer nofollow"
      className="text-brand underline underline-offset-2"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 pl-3 text-muted-foreground">{children}</blockquote>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left [&_td]:border-t [&_td]:py-1.5 [&_td]:pr-4 [&_th]:py-1.5 [&_th]:pr-4 [&_th]:font-medium">
        {children}
      </table>
    </div>
  ),
  code: ({ children }) => (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{children}</code>
  ),
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
};

/**
 * Shows what the model wrote. HTML stays plain text, and images are left out: loading one from
 * another site could carry private data in its address.
 */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="grid min-w-0 gap-3 text-sm leading-relaxed break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        disallowedElements={["img"]}
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

const COPIED_MS = 2000;

function CodeBlock({ children }: { children: React.ReactNode }) {
  const block = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(block.current?.textContent ?? "");
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <div className="relative min-w-0">
      <pre
        ref={block}
        tabIndex={0}
        className="overflow-x-auto rounded-lg border bg-background p-4 pr-12 text-xs leading-relaxed [&_code]:bg-transparent [&_code]:p-0"
      >
        {children}
      </pre>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={copied ? "Copied" : "Copy code"}
        className="absolute top-2 right-2 text-muted-foreground"
        onClick={() => void copy()}
      >
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      </Button>
    </div>
  );
}
