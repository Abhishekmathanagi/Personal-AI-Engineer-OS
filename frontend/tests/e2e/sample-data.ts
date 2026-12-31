import type { Page } from "@playwright/test";

import { addDays } from "../../lib/dates";
import { apiAs } from "./helpers";

/** Fills an account with a few weeks of made-up work, so every page has something to show. */
export async function addSampleData(page: Page) {
  const api = await apiAs(page);
  const { today } = await api.get("/dashboard");
  const day = (offset: number) => addDays(today, offset);

  const subjects = await api.get("/subjects");
  for (let ago = 1; ago <= 40; ago++) {
    if (ago % 6 === 0) continue; // a day off
    const subject = subjects[ago % 3];
    await api.post("/study/sessions", {
      subject_id: subject.id,
      topic_id: subject.topics[ago % 4].id,
      session_type: "learning",
      started_at: `${day(-ago)}T05:00:00Z`,
      duration_minutes: 30 + ((ago * 37) % 90),
      learned: "Notes from this session",
    });
  }

  for (const [title, category, priority, due] of [
    ["Read the attention paper", "learning", 3, -1],
    ["Add retries to the RAG app", "project", 3, 0],
    ["Solve two graph problems", "dsa", 2, 0],
    ["Prepare for the Acme interview", "applications", 2, 1],
  ] as const) {
    await api.post("/goals", { title, category, priority, due_date: day(due) });
  }

  for (const [index, [title, topic, difficulty, solved]] of (
    [
      ["Two Sum", "Arrays", "easy", true],
      ["Word Ladder", "Graphs", "hard", false],
      ["Number of Islands", "Graphs", "medium", true],
      ["LRU Cache", "Linked Lists", "medium", true],
      ["Coin Change", "Dynamic Programming", "medium", false],
      ["Valid Anagram", "Strings", "easy", true],
      ["Course Schedule", "Graphs", "medium", true],
    ] as const
  ).entries()) {
    const attempts = 1 + (index % 3);
    const practiced_on = day(-index);
    await api.post("/problems", { title, topic, difficulty, solved, attempts, practiced_on });
  }

  const project = await api.post("/projects", {
    name: "Paper Search",
    description: "Ask questions about research papers and get answers with sources.",
    category: "rag",
    status: "in_progress",
    tech_stack: ["Python", "FastAPI", "PostgreSQL"],
    deadline: day(5),
  });
  for (const [title, status] of [
    ["Split papers into chunks", "done"],
    ["Search by meaning", "done"],
    ["Measure the hit rate", "in_progress"],
    ["Show sources under each answer", "todo"],
  ]) {
    await api.post(`/projects/${project.id}/tasks`, { title, status });
  }
  await api.post("/projects", {
    name: "Movie Recommender",
    category: "machine_learning",
    status: "completed",
  });

  const skills = [];
  for (const [name, category, target_level] of [
    ["LangGraph", "ai_engineering", 4],
    ["Python", "programming", 4],
    ["Docker", "devops", 3],
  ]) {
    skills.push(await api.post("/skills", { name, category, target_level }));
  }
  await api.post(`/skills/${skills[0].id}/evidence`, {
    kind: "feature",
    title: "Added a tool node",
    happened_on: today,
  });

  const application = await api.post("/applications", {
    company: "Acme AI",
    role: "AI Engineer",
    status: "interview",
    follow_up_on: today,
  });
  for (const [company, role, status] of [
    ["Globex", "ML Engineer", "applied"],
    ["Initech", "AI Engineer", "assessment"],
    ["Umbrella", "Data Scientist", "rejected"],
  ]) {
    await api.post("/applications", { company, role, status });
  }
  await api.post(`/applications/${application.id}/interviews`, {
    round_name: "Technical round 1",
    kind: "technical",
    scheduled_at: `${day(2)}T06:00:00Z`,
  });

  return { today, project, skill: skills[0], application };
}
