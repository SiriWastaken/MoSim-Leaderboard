export type DiscordIdentity = {
  id: string;
  username: string;
  globalName?: string | null;
  avatar?: string | null;
  discriminator?: string | null;
};

export const modeOptions = [
  "FRC Illegal",
  "FRC Legal",
  "Kitbot",
  "Dogs",
  "Cheesy Poofs",
  "Double Dierouter",
  "Quadruple Dierouter",
] as const;

export type MoSimMode = (typeof modeOptions)[number];

export type LeaderboardEntry = {
  id: string;
  mode: MoSimMode;
  team: string;
  score: number;
  imageUrl: string;
  caption: string;
  tag: string;
  submittedBy: string;
  submittedAt: string;
  discordUserId?: string | null;
  discordAvatarUrl?: string | null;
  discordUsername?: string | null;
};

export type SiteLogEntry = {
  id: string;
  actor: string;
  action: string;
  detail: string;
  createdAt: string;
  mode?: MoSimMode | null;
};

export function getDiscordName(identity: DiscordIdentity | null | undefined) {
  if (!identity) return "Guest Pilot";

  return identity.globalName ?? identity.username ?? "Discord Pilot";
}

export function getDiscordAvatar(identity: DiscordIdentity | null | undefined) {
  if (!identity?.avatar) return null;

  return `https://cdn.discordapp.com/avatars/${identity.id}/${identity.avatar}.png?size=128`;
}

export function formatTimeLabel(value?: string | null) {
  if (!value) return "Just now";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function pickString(row: Record<string, unknown>, keys: string[], fallback = "") {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value;
  }

  return fallback;
}

function pickNumber(row: Record<string, unknown>, keys: string[], fallback = 0) {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }

  return fallback;
}

function pickMode(row: Record<string, unknown>) {
  const value = pickString(row, ["mode", "game_mode", "category"]);
  return (modeOptions.includes(value as MoSimMode) ? value : "FRC Legal") as MoSimMode;
}

export function normalizeLeaderboardRow(row: Record<string, unknown>): LeaderboardEntry {
  const id = pickString(row, ["id"], crypto.randomUUID());
  const imageUrl = pickString(row, ["image_url", "imageUrl", "screenshot_url", "screenshotUrl"]);

  return {
    id,
    mode: pickMode(row),
    team: pickString(row, ["team", "team_name", "name", "pilot_name"], "Unknown pilot"),
    score: pickNumber(row, ["score", "points"], 0),
    imageUrl,
    caption: pickString(row, ["caption", "notes", "comment", "description"]),
    tag: pickString(row, ["tag", "tags", "label", "category_tag"]),
    submittedBy: pickString(row, ["submitted_by", "submittedBy", "discord_username", "author"], "Discord user"),
    submittedAt: formatTimeLabel(pickString(row, ["created_at", "submitted_at", "createdAt"])),
    discordUserId: pickString(row, ["discord_user_id", "user_id"]) || null,
    discordAvatarUrl: pickString(row, ["discord_avatar_url", "avatar_url"]) || null,
    discordUsername: pickString(row, ["discord_username", "submitted_by", "submittedBy"]) || null,
  };
}

export function normalizeLogRow(row: Record<string, unknown>): SiteLogEntry {
  const id = pickString(row, ["id"], crypto.randomUUID());
  const mode = pickString(row, ["mode", "game_mode", "category"]);

  return {
    id,
    actor: pickString(row, ["actor", "actor_name", "user_name", "username"], "System"),
    action: pickString(row, ["action", "title", "event"], "Activity"),
    detail: pickString(row, ["detail", "message", "description"], ""),
    createdAt: formatTimeLabel(pickString(row, ["created_at", "createdAt", "timestamp"])),
    mode: modeOptions.includes(mode as MoSimMode) ? (mode as MoSimMode) : null,
  };
}

export function toggleMode(current: MoSimMode[], mode: MoSimMode) {
  return current.includes(mode) ? current.filter((value) => value !== mode) : [...current, mode];
}