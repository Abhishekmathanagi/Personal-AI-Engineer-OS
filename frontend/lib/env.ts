// Next.js replaces each of these by its exact name when it builds, so they can't be looped over.
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
};

export const isLoginConfigured = Boolean(env.supabaseUrl && env.supabaseKey);
