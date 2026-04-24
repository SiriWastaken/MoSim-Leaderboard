"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { normalizeLogRow, type SiteLogEntry } from "../mosim";
import {
  isSupabaseConfigured,
  siteLogsTable,
  supabase,
  supabaseSchemaHelp,
} from "../supabase";

export default function LogsPage() {
  const [logs, setLogs] = useState<SiteLogEntry[]>([]);
  const [status, setStatus] = useState(
    isSupabaseConfigured
      ? "Loading saved logs..."
      : "Configure Supabase env vars to load logs.",
  );
  const [isLoading, setIsLoading] = useState(Boolean(supabase));

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    const supabaseClient = client;

    let mounted = true;

    async function loadLogs() {
      setIsLoading(true);

      const logsResult = await supabaseClient
        .from(siteLogsTable)
        .select("*")
        .order("created_at", { ascending: false });

      if (!mounted) return;

      if (logsResult.error) {
        const tableMissing = logsResult.error.message.includes("Could not find the table");
        setStatus(
          tableMissing
            ? `Could not load logs: table '${siteLogsTable}' is missing. ${supabaseSchemaHelp}`
            : `Could not load logs: ${logsResult.error.message}`,
        );
        setLogs([]);
      } else {
        setLogs((logsResult.data ?? []).map((row) => normalizeLogRow(row as Record<string, unknown>)));
        setStatus("Live Supabase logs loaded.");
      }

      setIsLoading(false);
    }

    loadLogs().catch((error: unknown) => {
      if (!mounted) return;
      setStatus(error instanceof Error ? error.message : "Unable to load logs.");
      setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.22),_transparent_35%),linear-gradient(180deg,_#06111f_0%,_#071827_60%,_#03060b_100%)] text-slate-100">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:px-8">
        <aside className="sticky top-6 h-fit w-56 rounded-[2rem] border border-white/10 bg-white/5 p-4 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl">
          <p className="px-3 text-xs uppercase tracking-[0.4em] text-cyan-200/70">MoSim</p>
          <nav className="mt-3 grid gap-2">
            <Link
              href="/"
              className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Leaderboard
            </Link>
            <Link
              href="/submit"
              className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Submit
            </Link>
            <Link
              href="/logs"
              className="rounded-2xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950"
            >
              Logs
            </Link>
          </nav>
          <p className="mt-4 px-3 text-xs leading-5 text-slate-400">
            All submission and activity logs are listed here.
          </p>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-6 rounded-[2rem] border border-white/10 bg-white/5 px-6 py-5 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl">
            <h1 className="text-2xl font-semibold text-white sm:text-4xl">Logs</h1>
            <p className="mt-2 text-sm leading-6 text-slate-300">{status}</p>
          </header>

          <section className="rounded-[2rem] border border-white/10 bg-slate-950/75 p-5 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl">
            <h2 className="text-lg font-semibold text-white">Saved Logs</h2>
            <p className="mt-2 text-sm text-slate-300">Newest events appear first.</p>

            <div className="mt-5 space-y-3">
              {isLoading ? (
                <EmptyState title="Loading logs" text="Fetching saved logs from Supabase..." />
              ) : logs.length > 0 ? (
                logs.map((log) => (
                  <article key={log.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-semibold text-white">{log.action}</p>
                        <p className="mt-1 text-sm text-slate-300">{log.detail || "No detail."}</p>
                        {log.mode ? (
                          <p className="mt-2 inline-flex rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 text-xs font-semibold text-cyan-200">
                            {log.mode}
                          </p>
                        ) : null}
                      </div>
                      <div className="text-right text-xs text-slate-400">
                        <p>{log.actor}</p>
                        <p>{log.createdAt}</p>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <EmptyState title="No logs" text="Logs will appear after submissions or other events." />
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-[2rem] border border-dashed border-white/15 bg-white/5 p-8">
      <p className="text-lg font-semibold text-white">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
    </div>
  );
}
