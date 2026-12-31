/**
 * Stands in for OpenAI, so the tests are free and always get the same answers.
 * It speaks the same streaming format as POST /v1/responses. The question decides what happens.
 */
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";

const textOf = (content) =>
  typeof content === "string" ? content : (content ?? []).map((part) => part.text ?? "").join("");

/** Returns the tools to call, or the text to answer with. */
function reply(question, results) {
  if (question.includes("focus on today")) {
    if (results.length === 0) return { calls: [["read_today", {}]] };
    const { goals_for_today: goals } = JSON.parse(results[0]);
    const titles = goals.map((goal) => `- ${goal.title}`).join("\n");
    return {
      text: `## From your data\n\n${titles}\n\n## My estimate\n\nStart with **${goals[0]?.title}**.`,
    };
  }
  if (question.startsWith("Suggest a project")) {
    if (results.length === 0) {
      const project = {
        name: "Notes search",
        description: "Ask questions about your own notes.",
        category: "rag",
        tech_stack: ["Python", "FastAPI"],
      };
      const goal = {
        title: "Sketch the notes search",
        category: "project",
        priority: 3,
        estimated_minutes: 45,
        due_date: "2099-01-01",
      };
      return { calls: [["suggest_project", project], ["suggest_goal", goal]] };
    }
    return { text: "Build a small search over your notes. You can add it with the button." };
  }
  if (question.includes("code")) {
    return {
      text: "Here you go:\n\n```python\nprint('hello')\n```\n\n![x](https://evil.example/leak.png)",
    };
  }
  if (question.includes("slowly")) return { text: "One moment, this takes a while.", slow: true };
  return { text: `You asked: ${question}` };
}

function outputItems({ calls, text }) {
  if (!calls) {
    return [
      {
        type: "message",
        id: "msg_1",
        role: "assistant",
        status: "completed",
        content: [{ type: "output_text", text, annotations: [] }],
      },
    ];
  }
  return calls.map(([name, args], index) => ({
    type: "function_call",
    id: `fc_${index}`,
    call_id: `call_${index}`,
    name,
    arguments: JSON.stringify(args),
    status: "completed",
  }));
}

async function streamAnswer(response, body) {
  // Only what came after the last question belongs to it.
  const last = body.input.findLastIndex((item) => item.role === "user");
  const question = textOf(body.input[last].content);
  const results = body.input
    .slice(last)
    .filter((item) => item.type === "function_call_output")
    .map((item) => textOf(item.output));
  if (question.includes("no credit")) {
    const error = { message: "No credit", type: "insufficient_quota", code: "insufficient_quota" };
    response.writeHead(429, { "content-type": "application/json" });
    return response.end(JSON.stringify({ error }));
  }

  const answer = reply(question, results);
  const output = outputItems(answer);
  const base = { id: `resp_${randomUUID()}`, object: "response", created_at: 0, model: body.model };
  let sequence = 0;
  const send = (type, data) =>
    response.write(
      `event: ${type}\ndata: ${JSON.stringify({ type, sequence_number: sequence++, ...data })}\n\n`,
    );

  response.writeHead(200, { "content-type": "text/event-stream" });
  send("response.created", { response: { ...base, status: "in_progress", output: [] } });
  for (const [output_index, item] of output.entries()) {
    const place = { output_index, item_id: item.id };
    if (item.type === "function_call") {
      send("response.output_item.added", { output_index, item: { ...item, arguments: "" } });
      send("response.function_call_arguments.delta", { ...place, delta: item.arguments });
    } else {
      const part = { ...place, content_index: 0 };
      send("response.output_item.added", { output_index, item: { ...item, content: [] } });
      send("response.content_part.added", {
        ...part,
        part: { type: "output_text", text: "", annotations: [] },
      });
      for (const delta of answer.text.match(/\S+\s*|\s+/g)) {
        send("response.output_text.delta", { ...part, delta });
        await wait(answer.slow ? 1500 : 5);
        if (response.destroyed) return;
      }
      send("response.output_text.done", { ...part, text: answer.text });
    }
    send("response.output_item.done", { output_index, item });
  }
  const usage = {
    input_tokens: 100,
    input_tokens_details: { cached_tokens: 0 },
    output_tokens: 20,
    output_tokens_details: { reasoning_tokens: 0 },
    total_tokens: 120,
  };
  send("response.completed", { response: { ...base, status: "completed", output, usage } });
  response.end();
}

createServer(async (request, response) => {
  const chunks = await Array.fromAsync(request);
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
  const wellFormed =
    request.url === "/v1/responses" &&
    request.headers.authorization === "Bearer e2e" &&
    body.stream === true &&
    body.store === false; // OpenAI must not keep the conversation
  if (wellFormed) return streamAnswer(response, body);
  response.writeHead(400, { "content-type": "application/json" });
  response.end(JSON.stringify({ error: { message: "Unexpected request" } }));
}).listen(Number(process.env.PORT));
