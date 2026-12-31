import { describe, expect, it } from "vitest";

import { optionalDay, optionalLink } from "@/lib/forms";
import { isDelayed, parseTechStack, progressOf, projectHistory } from "@/lib/projects";
import { needAttention, recentLevelUps, summarizeCategories } from "@/lib/skills";
import type { ProjectDetail, Skill } from "@/types/api";

const TODAY = "2026-03-20";

const skill = (name: string, changes: Partial<Skill> = {}): Skill => ({
  id: name,
  name,
  category: "programming",
  level: 2,
  target_level: 4,
  supported_level: 2,
  description: "",
  resources: "",
  notes: "",
  next_step: "",
  last_practiced_on: null,
  evidence: [],
  level_changes: [],
  ...changes,
});

const project = (changes: Partial<ProjectDetail> = {}): ProjectDetail => ({
  id: "p",
  name: "RAG",
  description: "",
  category: "rag",
  status: "in_progress",
  priority: 2,
  tech_stack: [],
  github_url: "",
  live_url: "",
  docs_url: "",
  start_date: null,
  deadline: null,
  completed_on: null,
  tasks_done: 0,
  tasks_total: 0,
  created_at: "2026-03-01T12:00:00Z",
  updated_at: "2026-03-01T12:00:00Z",
  objectives: "",
  notes: "",
  tasks: [],
  milestones: [],
  ...changes,
});

describe("skills", () => {
  it("asks for attention only below the target and after two weeks", () => {
    const skills = [
      skill("exactly two weeks", { last_practiced_on: "2026-03-06" }),
      skill("stale", { last_practiced_on: "2026-03-05" }),
      skill("biggest gap", { level: 1, target_level: 5 }),
      skill("done", { level: 4 }),
    ];
    expect(needAttention(skills, TODAY).map(({ name }) => name)).toEqual(["biggest gap", "stale"]);
  });

  it("lists level-ups from the last 30 days, but not drops", () => {
    const change = (from_level: number, to_level: number, day: string) => ({
      from_level,
      to_level,
      changed_at: `${day}T12:00:00Z`,
    });
    const skills = [
      skill("a", { level_changes: [change(1, 2, "2026-03-10"), change(1, 2, "2026-01-01")] }),
      skill("b", { level_changes: [change(3, 2, "2026-03-19"), change(2, 3, "2026-03-18")] }),
    ];
    expect(recentLevelUps(skills, TODAY).map((item) => item.skill.name)).toEqual(["b", "a"]);
  });

  it("averages each category that has skills", () => {
    const skills = [skill("a", { level: 1 }), skill("b", { level: 2 }), skill("c", { category: "dsa" })];
    expect(summarizeCategories(skills)).toEqual([
      { label: "Programming", count: 2, level: 1.5, target: 4 },
      { label: "DSA", count: 1, level: 2, target: 4 },
    ]);
  });
});

describe("projects", () => {
  it("is late only after the deadline, and never once closed", () => {
    expect(isDelayed(project({ deadline: "2026-03-19" }), TODAY)).toBe(true);
    expect(isDelayed(project({ deadline: TODAY }), TODAY)).toBe(false);
    expect(isDelayed(project({ deadline: "2026-03-19", status: "completed" }), TODAY)).toBe(false);
  });

  it("has no progress without tasks", () => {
    expect(progressOf(project())).toBeNull();
    expect(progressOf(project({ tasks_done: 1, tasks_total: 3 }))).toBe(33);
  });

  it("reads a tech stack", () => {
    expect(parseTechStack(" Python, fastapi,,FastAPI , ")).toEqual(["Python", "fastapi"]);
  });

  it("tells the history newest first", () => {
    const history = projectHistory(
      project({
        completed_on: "2026-03-10",
        milestones: [
          { id: "m", title: "Demo", due_date: null, completed_at: "2026-03-05T12:00:00Z" },
          { id: "n", title: "Later", due_date: null, completed_at: null },
        ],
      }),
    );
    expect(history.map(({ text }) => text)).toEqual([
      "Project completed",
      'Reached milestone "Demo"',
      "Project added",
    ]);
  });
});

describe("form rules", () => {
  it("accepts web links only", () => {
    expect(optionalLink.safeParse("https://github.com/me").success).toBe(true);
    expect(optionalLink.safeParse("").success).toBe(true);
    expect(optionalLink.safeParse("javascript:alert(1)").success).toBe(false);
    expect(optionalLink.safeParse("github.com/me").success).toBe(false);
  });

  it("turns an empty date into no date", () => {
    expect(optionalDay.parse("")).toBeNull();
    expect(optionalDay.parse("2026-03-20")).toBe("2026-03-20");
  });
});
