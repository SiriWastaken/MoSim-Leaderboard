"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";

import { modeOptions, type MoSimMode } from "../mosim";
import { isSupabaseConfigured, leaderboardTable, siteLogsTable, storageBucket, supabase, supabaseSchemaHelp } from "../supabase";

type FormState = {
  name: string;
  mode: MoSimMode;
  team: string;
  score: string;
  caption: string;
  tag: string;
  imageUrl: string;
};

const defaultForm: FormState = {
  name: "",
  mode: "FRC Legal",
  team: "",
  score: "",
  caption: "",
  tag: "",
  imageUrl: "",
};

export default function SubmitPage() {
  const [form, setForm] = useState(defaultForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState(
    isSupabaseConfigured ? "Enter your name and submit a score." : "Configure Supabase to enable submissions.",
  );

  const createLog = async (action: string, detail: string) => {
    if (!supabase) return;

    await supabase.from(siteLogsTable).insert({
      actor: form.name.trim() || "Guest Pilot",
      action,
      detail,
      mode: form.mode,
    });
  };

  const submitScore = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!supabase) {
      setStatus("Supabase is not configured.");
      return;
    }

    const score = Number.parseInt(form.score, 10);
    if (!form.name.trim() || !form.team.trim() || Number.isNaN(score) || score <= 0) {
      setStatus("Enter your name, team/player, and a valid score.");
      return;
    }

    setIsSubmitting(true);

    let resolvedImageUrl = form.imageUrl.trim();

    if (imageFile) {
      const safeName = form.name.trim().replace(/[^a-zA-Z0-9._-]/g, "-");
      const safeFile = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const filePath = `${safeName}/${Date.now()}-${safeFile}`;
      const uploadResult = await supabase.storage
        .from(storageBucket)
        .upload(filePath, imageFile, { upsert: false, contentType: imageFile.type || "image/png" });

      if (!uploadResult.error) {
        resolvedImageUrl = supabase.storage.from(storageBucket).getPublicUrl(uploadResult.data.path).data.publicUrl;
      }
    }

    const insertResult = await supabase.from(leaderboardTable).insert({
      mode: form.mode,
      team: form.team.trim(),
      score,
      image_url: resolvedImageUrl,
      caption: form.caption.trim(),
      notes: form.caption.trim(),
      tag: form.tag.trim(),
      submitted_by: form.name.trim(),
      discord_username: form.name.trim(),
    });

    if (insertResult.error) {
      const tableMissing = insertResult.error.message.includes("Could not find the table");
      setStatus(
        tableMissing
          ? `Could not save score: table '${leaderboardTable}' is missing. ${supabaseSchemaHelp}`
          : insertResult.error.message,
      );
      setIsSubmitting(false);
      return;
    }

    await createLog(
      "Score submitted",
      `${form.team.trim()} posted ${score.toLocaleString()} points in ${form.mode}${form.tag.trim() ? ` with #${form.tag.trim()}` : ""}.`,
    );

    setStatus("Submission saved to Supabase.");
    setForm(defaultForm);
    setImageFile(null);
    setIsSubmitting(false);
  };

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
            <Link href="/submit" className="rounded-2xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950">
              Submit
            </Link>
            <Link
              href="/logs"
              className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Logs
            </Link>
          </nav>
          <p className="mt-4 px-3 text-xs leading-5 text-slate-400">Enter your name manually to submit scores.</p>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-6 rounded-[2rem] border border-white/10 bg-white/5 px-6 py-5 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.5em] text-cyan-200/70">MoSim submit</p>
                <h1 className="mt-1 text-3xl font-semibold text-white sm:text-4xl">Upload a new score run</h1>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-slate-200">
                  {isSupabaseConfigured ? "Supabase ready" : "Supabase missing"}
                </span>
                <Link
                  href="/"
                  className="rounded-full bg-cyan-400 px-4 py-1.5 font-semibold text-slate-950 transition hover:brightness-110"
                >
                  View leaderboard
                </Link>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">{status}</p>
          </header>

          <section className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
            <form
              onSubmit={submitScore}
              className="rounded-[2rem] border border-white/10 bg-slate-950/75 p-6 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl"
            >
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Name">
                  <input
                    value={form.name}
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                    placeholder="Your name"
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                  />
                </Field>
                <Field label="Type">
                  <select
                    value={form.mode}
                    onChange={(event) => setForm((current) => ({ ...current, mode: event.target.value as MoSimMode }))}
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400/50"
                  >
                    {modeOptions.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Team / player">
                  <input
                    value={form.team}
                    onChange={(event) => setForm((current) => ({ ...current, team: event.target.value }))}
                    placeholder="Team 190 · Gompei and the HERD"
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                  />
                </Field>
                <Field label="Score">
                  <input
                    value={form.score}
                    onChange={(event) => setForm((current) => ({ ...current, score: event.target.value }))}
                    placeholder="1840"
                    inputMode="numeric"
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                  />
                </Field>
                <Field label="Image URL">
                  <input
                    value={form.imageUrl}
                    onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))}
                    placeholder="https://... or leave blank and upload a file"
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                  />
                </Field>
              </div>

              <div className="mt-4">
                <Field label="Screenshot file">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                    className="block w-full rounded-2xl border border-dashed border-white/15 bg-white/5 px-4 py-3 text-sm text-slate-300 file:mr-4 file:rounded-full file:border-0 file:bg-cyan-400 file:px-4 file:py-2 file:font-semibold file:text-slate-950"
                  />
                </Field>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  If you upload a file, it will try to store it in the <span className="text-slate-200">{storageBucket}</span> Supabase bucket.
                </p>
              </div>

              <div className="mt-4">
                <Field label="Caption">
                  <textarea
                    value={form.caption}
                    onChange={(event) => setForm((current) => ({ ...current, caption: event.target.value }))}
                    rows={5}
                    placeholder="Write a caption for this run..."
                    className="w-full resize-none rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                  />
                </Field>
              </div>

              <div className="mt-4">
                <Field label="Tag">
                  <input
                    value={form.tag}
                    onChange={(event) => setForm((current) => ({ ...current, tag: event.target.value.replace(/\s+/g, "-") }))}
                    placeholder="example: autonomous"
                    className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                  />
                </Field>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-5 inline-flex w-full items-center justify-center rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-3 font-semibold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? "Saving..." : "Submit score"}
              </button>
            </form>

            <aside className="space-y-5">
              <section className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl">
                <p className="text-xs uppercase tracking-[0.45em] text-cyan-200/70">Identity</p>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Your name is attached to every submission and shown on the leaderboard.
                </p>
              </section>

              <section className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-2xl shadow-cyan-950/10 backdrop-blur-xl">
                <p className="text-xs uppercase tracking-[0.45em] text-cyan-200/70">What gets saved</p>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-300">
                  <li>Type, team, score, caption, tag, and screenshot URL go into Supabase.</li>
                  <li>A log row is added for every successful submission.</li>
                  <li>If a file is chosen, it uploads to Supabase Storage (bucket: {storageBucket}).</li>
                </ul>
              </section>
            </aside>
          </section>
        </div>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-200">{label}</span>
      {children}
    </label>
  );
}
