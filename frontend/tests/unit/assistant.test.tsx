import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { Markdown } from "@/components/assistant/markdown";
import { readLines } from "@/lib/api/stream";

function streamOf(...pieces: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      pieces.forEach((piece) => controller.enqueue(piece));
      controller.close();
    },
  });
}

test("lines are put back together, even when a letter is split in half", async () => {
  const bytes = new TextEncoder().encode('{"text":"é"}\n\n{"b":2}\n{"last":3}');
  const half = bytes.indexOf(0xc3) + 1; // "é" is two bytes
  const lines = await Array.fromAsync(readLines(streamOf(bytes.slice(0, half), bytes.slice(half))));
  expect(lines).toEqual(['{"text":"é"}', '{"b":2}', '{"last":3}']);
});

test("leaving early stops the download", async () => {
  let cancelled = false;
  const endless = new ReadableStream<Uint8Array>({
    pull: (controller) => controller.enqueue(new TextEncoder().encode("line\n")),
    cancel: () => void (cancelled = true),
  });
  for await (const line of readLines(endless)) {
    expect(line).toBe("line");
    break;
  }
  expect(cancelled).toBe(true);
});

test("answers can't load images, run HTML or use script links", () => {
  const { container } = render(
    <Markdown
      text={
        "![x](https://evil.example/a.png)\n\n<img src=x onerror=alert(1)>\n\n[bad](javascript:alert(1)) [good](https://example.com)"
      }
    />,
  );
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getByText("bad").getAttribute("href")).toBe("");
  const good = screen.getByRole("link", { name: "good" });
  expect(good).toHaveProperty("target", "_blank");
  expect(good.getAttribute("rel")).toContain("noreferrer");
});

test("the headings for facts and estimates get an icon, others don't", () => {
  render(<Markdown text={"## From your data\n\n## My estimate\n\n## Other"} />);
  const icons = screen.getAllByRole("heading").map((h) => h.querySelector("svg") !== null);
  expect(icons).toEqual([true, true, false]);
});
