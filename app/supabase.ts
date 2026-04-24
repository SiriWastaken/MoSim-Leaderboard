import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABAS_ANOM_KEY ??
  "";

const isSecretKey = supabaseAnonKey.startsWith("sb_secret_");

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey && !isSecretKey);

export const supabaseConfigError =
  !supabaseUrl || !supabaseAnonKey
    ? "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY."
    : isSecretKey
      ? "NEXT_PUBLIC_SUPABASE_ANON_KEY must be a public anon/publishable key, not an sb_secret key."
      : null;

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const leaderboardTable = process.env.NEXT_PUBLIC_SUPABASE_LEADERBOARD_TABLE ?? "leaderboard_entries";
export const siteLogsTable = process.env.NEXT_PUBLIC_SUPABASE_LOGS_TABLE ?? "site_logs";
export const storageBucket = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET ?? "score-images";

export const supabaseSchemaHelp =
  "Run supabase/schema.sql in the Supabase SQL Editor, or set NEXT_PUBLIC_SUPABASE_LEADERBOARD_TABLE and NEXT_PUBLIC_SUPABASE_LOGS_TABLE to your existing table names.";