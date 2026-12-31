/** Next.js re-creates this on every page change, which replays the entrance animation. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-in duration-300 ease-out fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none">
      {children}
    </div>
  );
}
