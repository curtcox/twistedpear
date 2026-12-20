/**
 * Default tp-doc metadata for the register documents, one row per file. Every
 * other default below is a path rule.
 * @type {Record<string, { register: string; lifecycle: string; audited: string }>}
 */
const REGISTER_DOCS = {
  "STATUS-COMPLETE.md": {
    register: "complete",
    lifecycle: "live",
    audited: "2026-07-19",
  },
  "STATUS-COMPLETE-PHASES.md": {
    register: "complete",
    lifecycle: "live",
    audited: "2026-07-19",
  },
  "STATUS-COMPLETE-PIPELINE.md": {
    register: "complete",
    lifecycle: "live",
    audited: "2026-07-19",
  },
  "STATUS-COMPLETE-APPS.md": {
    register: "complete",
    lifecycle: "live",
    audited: "2026-07-19",
  },
  "TASKS.md": { register: "work", lifecycle: "live", audited: "2026-12-20" },
  "TASKS-done.md": {
    register: "work",
    lifecycle: "live",
    audited: "2026-12-20",
  },
  "STATUS-HARDWARE.md": {
    register: "hardware",
    lifecycle: "live",
    audited: "2026-07-16",
  },
  "RELEASE-PLAN.md": {
    register: "release",
    lifecycle: "planned",
    audited: "2026-07-18",
  },
};

/**
 * Default tp-doc metadata for tracked markdown paths (relative to repo root).
 *
 * @param {string} relPath POSIX path
 * @returns {{ lifecycle: string; audited: string; register: string }}
 */
export function defaultTpDocForPath(relPath) {
  const known = REGISTER_DOCS[relPath];
  if (known) return { ...known };
  const lifecycle = lifecycleForPath(relPath);
  return {
    lifecycle,
    audited: auditedForPath(relPath, lifecycle),
    register: "none",
  };
}

/** @param {string} relPath */
function liveLifecyclePath(relPath) {
  return (
    relPath === "README.md" ||
    relPath === "docs/README.md" ||
    relPath === "specs/README.md" ||
    relPath.startsWith("specs/spec-") ||
    relPath.startsWith("apps/handbook/content/")
  );
}

/** @param {string} relPath */
function lifecycleForPath(relPath) {
  if (relPath.startsWith("archive/")) return "historical";
  // `docs/<topic>-plan.md` is the planned half of a live/planned pair; the live half is
  // `docs/<topic>.md`. See docs/README.md, "How to tell current from planned".
  if (/-plan\.md$/.test(relPath)) return "planned";
  if (liveLifecyclePath(relPath)) return "live";
  return "reference";
}

/** @param {string} relPath @param {string} lifecycle */
function auditedForPath(relPath, lifecycle) {
  if (relPath === "README.md" || relPath === "docs/README.md")
    return "2026-07-19";
  if (relPath.startsWith("specs/")) return "2026-07-20";
  if (lifecycle === "historical") return "2026-07-20";
  if (relPath.startsWith("apps/handbook/content/")) return "2026-07-10";
  return "2026-07-20";
}

/** The register documents, for checks that treat them as a sanctioned group. */
export const REGISTER_DOC_PATHS = Object.keys(REGISTER_DOCS);
