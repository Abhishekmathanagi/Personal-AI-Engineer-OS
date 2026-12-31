import type { z } from "zod";

import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";

const TIMEOUT_MS = 15_000;

/** An error whose message is safe to show. Status 0 means the backend couldn't be reached. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown };

/** Calls the backend as the signed-in person. Anything but a good answer becomes an ApiError. */
export async function request(
  path: string,
  { method = "GET", body, signal }: RequestOptions & { signal: AbortSignal },
): Promise<Response> {
  const { data } = await createClient().auth.getSession(); // renews an expired token
  let response: Response;
  try {
    response = await fetch(`${env.apiUrl}/api${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${data.session?.access_token ?? ""}`,
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error; // on purpose
    throw new ApiError("Can't reach the backend. Check that it is running.", 0);
  }
  if (!response.ok) throw new ApiError(errorMessage(await readJson(response)), response.status);
  return response;
}

/** Calls the backend and checks the shape of the answer. */
export async function api<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  options: RequestOptions = {},
): Promise<z.infer<Schema>> {
  const response = await request(path, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const payload: unknown = response.status === 204 ? undefined : await readJson(response);

  const result = schema.safeParse(payload);
  if (!result.success) {
    console.error(`Unexpected response from ${options.method ?? "GET"} ${path}`, result.error);
    throw new ApiError("The backend sent something unexpected.", response.status);
  }
  return result.data;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

/** The backend sends { detail: "text" }, or a list of problems when validation fails. */
export function errorMessage(payload: unknown): string {
  const detail =
    typeof payload === "object" && payload !== null && "detail" in payload
      ? payload.detail
      : undefined;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === "string") return detail[0].msg;
  return "Something went wrong. Try again.";
}

/** Adds the filters that are set: withQuery("/goals", { view: "today" }) → "/goals?view=today" */
export function withQuery(path: string, params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query.size > 0 ? `${path}?${query}` : path;
}
