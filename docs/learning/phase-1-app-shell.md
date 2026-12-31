# Phase 1: the app shell

The "shell" is everything that stays on screen while you move between pages: the sidebar, the top bar and the command palette.

## The tools, in one line each

| Tool | What it does | Compare it to |
|---|---|---|
| React | Builds the screen from small reusable pieces called components | Python functions that return a piece of screen |
| Next.js | Adds pages, URLs and a build step on top of React | FastAPI routes, but for screens |
| TypeScript | JavaScript with types | Python type hints, but checked before the app is built |
| Tailwind CSS | Styles written as short class names | `p-4` means "add padding" |
| shadcn/ui | Ready-made buttons, menus and dialogs, copied into your project | Code you own and can edit |
| Motion | Animations | |

## How a page appears

When you open `/skills`:

1. Next.js finds `app/skills/page.tsx`. **The folder name is the URL.**
2. It wraps the page in `app/layout.tsx`, which adds the shell.
3. `app/template.tsx` plays the small fade-in.

## A component

```tsx
export function PageHeader({ title }: { title: string }) {
  return <h1 className="text-2xl">{title}</h1>;
}
```

This is a function. It takes a `title`, which must be a string, and returns some screen. You use it like an HTML tag: `<PageHeader title="Skills" />`.

## State

State is a value that redraws the screen when it changes. From `components/shell/app-shell.tsx`:

```tsx
const [paletteOpen, setPaletteOpen] = useState(false);
```

Calling `setPaletteOpen(true)` makes React redraw, and the command palette appears.

## Files to read, in this order

1. `lib/navigation.ts`: one list of pages. The sidebar, breadcrumbs, command palette and dashboard all use it.
2. `app/dashboard/page.tsx`: a short page made of two components.
3. `components/shell/app-shell.tsx`: puts the shell together and listens for Cmd+K.
4. `app/globals.css`: every colour, for light and dark mode.

## Try it yourself

1. **Change the main colour.** In `app/globals.css`, find `--primary` inside `.dark` and change the last number, `292`, to `160`. Save and look at the browser.
2. **Change a greeting.** In `lib/greeting.ts`, change "Working late" to your own text. Then run `npm test`. A test fails, because it still expects the old text. Update `tests/unit/greeting.test.ts` so it passes again.

## Questions an interviewer might ask

**Why keep all the pages in one list?**
So there is one place to change. Adding a page updates the sidebar, breadcrumbs and command palette together.

**What is the difference between a server and a client component?**
Server components are turned into HTML before they reach the browser. Client components also run in the browser, so they can handle clicks and state. They start with `"use client"`.

**Why is the greeting worked out in the browser?**
The server may be in another timezone, so only the browser knows your local time.

**Why is the sidebar setting saved in the browser and not a database?**
It is only a display choice for one device. Real data, such as study sessions, goes in PostgreSQL from phase 2.
