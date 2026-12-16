/**
 * Service families studied before building SynapxIA, shown on the landing page.
 * Source: `Services Evaluated.md` at the repo root; keep both in sync.
 * Texts live in i18n under `evaluated_platforms.families.{key}`. Product names
 * are not translated; an entry with `i18n` is a generic term that is.
 */
export interface EvaluatedPlatform {
  name?: string;
  i18n?: string;
}
export interface EvaluatedFamily {
  key: string;
  icon: string;
  platforms: EvaluatedPlatform[];
  source?: { label: string; url: string };
}

const named = (...names: string[]): EvaluatedPlatform[] => names.map((name) => ({ name }));

export const evaluatedFamilies: EvaluatedFamily[] = [
  {
    key: "devops",
    icon: "command-line",
    platforms: named("GitHub", "GitLab", "Azure DevOps"),
    source: { label: "GitHub Docs", url: "https://docs.github.com/discussions" },
  },
  {
    key: "artifacts",
    icon: "archive-box",
    platforms: named("JFrog Artifactory", "Sonatype Nexus"),
    source: { label: "JFrog", url: "https://jfrog.com/artifactory/" },
  },
  {
    key: "portals",
    icon: "squares-2x2",
    platforms: named("Backstage", "Port", "Datadog IDP"),
    source: {
      label: "Backstage",
      url: "https://backstage.io/docs/features/software-catalog/descriptor-format/",
    },
  },
  {
    key: "ai_hubs",
    icon: "sparkles",
    platforms: named("Hugging Face Hub", "LangSmith"),
    source: { label: "Hugging Face", url: "https://huggingface.co/docs/hub/en/index" },
  },
  {
    key: "communities",
    icon: "chat-bubble-left-right",
    platforms: named("Stack Internal", "Discourse", "GitHub Discussions"),
    source: { label: "Stack Overflow Business", url: "https://stackoverflow.co/internal/" },
  },
  {
    key: "initiatives",
    icon: "rocket-launch",
    platforms: named("Aha!", "Productboard", "Jira Product Discovery"),
    source: { label: "Aha!", url: "https://www.aha.io/" },
  },
  {
    key: "analytics",
    icon: "presentation-chart-bar",
    platforms: named("Power BI", "Looker Studio", "Tableau", "Metabase", "Superset"),
    source: { label: "Microsoft Learn", url: "https://learn.microsoft.com/power-bi/" },
  },
  {
    key: "processes",
    icon: "share",
    platforms: [
      { i18n: "evaluated_platforms.bpmn_tools" },
      { i18n: "evaluated_platforms.process_maps" },
      { i18n: "evaluated_platforms.porter" },
    ],
  },
];
