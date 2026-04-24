"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import {
  modeOptions,
  normalizeLeaderboardRow,
  type LeaderboardEntry,
} from "./mosim";
import { isSupabaseConfigured, leaderboardTable, supabase, supabaseSchemaHelp } from "./supabase";

export default function Home() {
  const [scores, setScores] = useState<LeaderboardEntry[]>([]);
  const [status, setStatus] = useState(
    isSupabaseConfigured ? "Loading live MoSim data..." : "Configure Supabase env vars to load live data.",
  );
  const [isLoading, setIsLoading] = useState(Boolean(supabase));

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    const supabaseClient = client;

    let mounted = true;

    async function loadData() {
      setIsLoading(true);

      const scoresResult = await supabaseClient
        .from(leaderboardTable)
        .select("*")
        .order("score", { ascending: false })
        .order("created_at", { ascending: false });

      if (!mounted) return;

      if (scoresResult.error) {
        const tableMissing = scoresResult.error.message.includes("Could not find the table");
        setStatus(
          tableMissing
            ? `Could not load scores: table '${leaderboardTable}' is missing. ${supabaseSchemaHelp}`
            : `Could not load scores: ${scoresResult.error.message}`,
        );
        setScores([]);
      } else {
        setScores((scoresResult.data ?? []).map((row) => normalizeLeaderboardRow(row as Record<string, unknown>)));
      }
      setIsLoading(false);
    }

    loadData().catch((error: unknown) => {
      if (!mounted) return;
      setStatus(error instanceof Error ? error.message : "Unable to load Supabase data.");
      setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const topScorer = useMemo(() => scores[0] ?? null, [scores]);

  const leaderboardsByMode = useMemo(
    () => modeOptions.map((mode) => ({ mode, entries: scores.filter((entry) => entry.mode === mode) })),
    [scores],
  );

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.22),_transparent_35%),linear-gradient(180deg,_#06111f_0%,_#071827_60%,_#03060b_100%)] text-slate-100">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:px-8">
        <aside className="sticky top-6 h-fit w-56 rounded-[2rem] border border-white/10 bg-white/5 p-4 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl">
          <p className="px-3 text-xs uppercase tracking-[0.4em] text-cyan-200/70">MoSim</p>
          <nav className="mt-3 grid gap-2">
            <Link href="/" className="rounded-2xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950">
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
              className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Logs
            </Link>
          </nav>
          <p className="mt-4 px-3 text-xs leading-5 text-slate-400">
            This page shows every mode leaderboard, plus current top scorer.
          </p>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-6 rounded-[2rem] border border-white/10 bg-white/5 px-6 py-5 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl">
            <h1 className="text-2xl font-semibold text-white sm:text-4xl">Leaderboard</h1>
            <p className="mt-2 text-sm leading-6 text-slate-300">{status}</p>
          </header>

          <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="rounded-[2rem] border border-white/10 bg-slate-950/75 p-5 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl">
              <h2 className="text-lg font-semibold text-white">All Mode Leaderboards</h2>
              <p className="mt-2 text-sm text-slate-300">Each section shows all entries for that mode, sorted by score.</p>

              <div className="mt-5 space-y-8">
                {isLoading ? (
                  <EmptyState title="Loading entries" text="Fetching scores from Supabase..." />
                ) : scores.length > 0 ? (
                  leaderboardsByMode.map(({ mode, entries }) => (
                    <section key={mode}>
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h3 className="text-xl font-semibold text-white">{mode}</h3>
                        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
                          {entries.length} entries
                        </span>
                      </div>

                      {entries.length === 0 ? (
                        <EmptyState title="No entries" text="No submissions yet for this mode." compact />
                      ) : (
                        <div className="space-y-4">
                          {entries.map((entry, index) => (
                            <article key={entry.id} className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/5">
                              <div className="grid gap-0 lg:grid-cols-[280px_minmax(0,1fr)]">
                                <div className="relative min-h-[200px] bg-slate-900">
                                  {entry.imageUrl ? (
                                    <img
                                      src={entry.imageUrl}
                                      alt={`${entry.team} submission screenshot`}
                                      className="h-full w-full object-cover"
                                      loading="lazy"
                                    />
                                  ) : (
                                    <div className="grid h-full min-h-[200px] place-items-center text-sm uppercase tracking-[0.25em] text-slate-400">
                                      No image
                                    </div>
                                  )}
                                  <div className="absolute left-3 top-3 rounded-full border border-white/15 bg-slate-950/80 px-3 py-1 text-xs font-semibold text-cyan-200">
                                    #{index + 1}
                                  </div>
                                </div>
                                <div className="p-6">
                                  <div className="flex flex-wrap items-center gap-3">
                                    <h4 className="text-2xl font-semibold text-white">{entry.team}</h4>
                                    <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                                      {entry.score.toLocaleString()} pts
                                    </span>
                                    {entry.tag ? (
                                      <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-400/10 px-3 py-1 text-xs font-semibold text-fuchsia-100">
                                        #{entry.tag}
                                      </span>
                                    ) : null}
                                  </div>
                                  <p className="mt-3 text-sm leading-7 text-slate-300">
                                    {entry.caption || "No caption provided."}
                                  </p>
                                  <p className="mt-4 text-xs text-slate-400">
                                    Submitted by: {entry.submittedBy} · {entry.submittedAt}
                                  </p>
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>
                      )}
                    </section>
                  ))
                ) : (
                  <EmptyState title="No entries" text="No submissions found in any leaderboard yet." />
                )}
              </div>
            </div>

            <aside className="space-y-5">
              <section className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl">
                <p className="text-xs uppercase tracking-[0.45em] text-cyan-200/70">Top scorer</p>
                {topScorer ? (
                  <div className="mt-4 space-y-4">
                    <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-950/80">
                      {topScorer.imageUrl ? (
                        <img
                          src={topScorer.imageUrl}
                          alt={`${topScorer.team} submission screenshot`}
                          className="h-60 w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="grid h-60 place-items-center bg-[linear-gradient(135deg,_rgba(34,211,238,0.18),_rgba(14,165,233,0.04))] text-sm uppercase tracking-[0.35em] text-cyan-100/70">
                          No image available
                        </div>
                      )}
                    </div>
                    <div>
                      <h2 className="text-2xl font-semibold text-white">{topScorer.team}</h2>
                      <p className="mt-2 text-sm uppercase tracking-[0.35em] text-cyan-200/70">{topScorer.mode}</p>
                      <p className="mt-3 text-5xl font-black text-cyan-200">{topScorer.score.toLocaleString()}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-300">{topScorer.caption || "No caption provided."}</p>
                      {topScorer.tag ? (
                        <p className="mt-3 inline-flex rounded-full border border-fuchsia-400/30 bg-fuchsia-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-fuchsia-100">
                          #{topScorer.tag}
                        </p>
                      ) : null}
                    </div>
                    <div className="grid gap-3 text-sm text-slate-300">
                      <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
                        <span className="font-medium text-white">Submitted by</span>
                        <p className="mt-1">{topScorer.submittedBy}</p>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
                        <span className="font-medium text-white">Uploaded</span>
                        <p className="mt-1">{topScorer.submittedAt}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyState title="No leader yet" text="Submit an entry to create a leaderboard leader." compact />
                )}
              </section>

              <section className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl">
                <p className="text-xs uppercase tracking-[0.45em] text-cyan-200/70">Need activity logs?</p>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Logs are now in their own tab for a cleaner leaderboard view.
                </p>
                <Link
                  href="/logs"
                  className="mt-4 inline-flex rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110"
                >
                  Open Logs
                </Link>
              </section>
            </aside>
          </section>
        </div>
      </div>
    </main>
  );
}

function EmptyState({
  title,
  text,
  compact,
}: {
  title: string;
  text: string;
  compact?: boolean;
}) {
  return (
    <div className={`rounded-[2rem] border border-dashed border-white/15 bg-white/5 ${compact ? "p-4" : "p-8"}`}>
      <p className="text-lg font-semibold text-white">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
    </div>
  );
}
