import { BrandMark } from "@/components/shell/brand";

type AuthCardProps = { title: string; description: string; children: React.ReactNode };

export function AuthCard({ title, description, children }: AuthCardProps) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
      />
      <div className="relative w-full max-w-sm rounded-2xl border bg-card p-6 sm:p-8">
        <BrandMark />
        <h1 className="mt-5 text-xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">{description}</p>
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
