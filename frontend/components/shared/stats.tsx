type Stat = { label: string; value: React.ReactNode; note?: string };

/** A row of headline numbers. */
export function Stats({ items }: { items: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
      {items.map(({ label, value, note }) => (
        <div key={label} className="-mr-px -mb-px border-r border-b px-5 py-4">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{value}</dd>
          {note && <dd className="mt-0.5 text-xs text-muted-foreground">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}
