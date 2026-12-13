// Icon galleries offered when creating/editing a profile (/admin/profiles), a
// role (/collab/roles) or a team (/collab/teams).
// `profiles.icon` stores the slug of an SVG in src/images/icons/ — the same
// convention as `modules.icon` / `options.icon` — so any surface can render it
// with `iconSvg(slug)`. Each entry's label is `profile_icons.<slug>` in i18n.

const icons = import.meta.glob("/src/images/icons/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** Raw SVG markup for an icon slug, or "" when there is no such file. */
export function iconSvg(slug: string | null | undefined): string {
  if (!slug) return "";
  return icons[`/src/images/icons/${slug}.svg`] ?? "";
}

/** Every icon slug in src/images/icons/, alphabetical (module/option pickers). */
export const ALL_ICON_SLUGS: string[] = Object.keys(icons)
  .map((p) => p.slice(p.lastIndexOf("/") + 1, -".svg".length))
  .sort();

/** Typical organizational roles, in gallery order. All are people icons (a
 * person with a role badge; Tabler Icons, MIT), stored as `person-*.svg`. */
export const PROFILE_ICON_SLUGS = [
  "person-shield",    // Administrator
  "person-cog",       // Operations
  "person-star",      // Leader / manager
  "person-group",     // Team
  "person-users",     // Collaborator
  "person-check",     // Approver
  "person-search",    // Reviewer
  "person-scan",      // Auditor
  "person-code",      // Developer
  "person-bolt",      // Data / AI specialist
  "person-edit",      // Content editor
  "person-share",     // Marketing / communications
  "person-dollar",    // Finance
  "person-heart",     // Human resources
  "person-plus",      // Recruiter
  "person-question",  // Support
  "person-screen",    // Trainer
  "person-pin",       // Field staff
  "person-square",    // Guest / external
  "person-circle",    // Generic user
] as const;

export interface IconOption {
  value: string;
  label: string;
  svg: string;
}

/** Every icon as a gallery choice, labeled by its slug (CrudModal `iconSearch`). */
export const ALL_ICON_OPTIONS: IconOption[] = ALL_ICON_SLUGS.map((slug) => ({
  value: slug,
  label: slug,
  svg: iconSvg(slug),
}));

export const PROFILE_ICON_OPTIONS: IconOption[] = PROFILE_ICON_SLUGS.map((slug) => ({
  value: slug,
  label: `profile_icons.${slug}`,
  svg: iconSvg(slug),
}));

/** Collaboration roles (/collab/roles), in gallery order. Same people style as
 * the profile icons; the badges drawn for this project (server, browser, bug,
 * up, cube, crown, message, layers, infinity) follow Tabler's grid and stroke. */
export const ROLE_ICON_SLUGS = [
  "person-server",    // Backend
  "person-browser",   // Frontend
  "person-bug",       // QA
  "person-check",     // Quality approval
  "person-star",      // Team lead / manager
  "person-up",        // Technical lead
  "person-cube",      // Architect
  "person-crown",     // Executive
  "person-message",   // Consultant
  "person-cog",       // Automation
  "person-layers",    // Platform
  "person-infinity",  // DevOps
  "person-code",      // Developer
  "person-bolt",      // Data / AI
  "person-search",    // Analyst
  "person-edit",      // Designer / writer
  "person-question",  // Support
  "person-circle",    // Generic
] as const;

/** Teams (/collab/teams), in gallery order: outline emblems in the style of the
 * module and option icons. */
export const TEAM_ICON_SLUGS = [
  "user-group",
  "rocket-launch",
  "sparkles",
  "light-bulb",
  "cube",
  "compass",
  "beaker",
  "cpu-chip",
  "command-line",
  "server-stack",
  "chart-bar",
  "shield-check",
  "academic-cap",
  "brain",
  "route",
  "swatch",
] as const;

export const ROLE_ICON_OPTIONS: IconOption[] = ROLE_ICON_SLUGS.map((slug) => ({
  value: slug,
  label: `role_icons.${slug}`,
  svg: iconSvg(slug),
}));

export const TEAM_ICON_OPTIONS: IconOption[] = TEAM_ICON_SLUGS.map((slug) => ({
  value: slug,
  label: `team_icons.${slug}`,
  svg: iconSvg(slug),
}));
