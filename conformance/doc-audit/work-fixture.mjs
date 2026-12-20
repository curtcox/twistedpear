import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * A throwaway git repo shaped like the real one: the finished-work ledgers, the
 * Tasklines work list (TASKS.md), and the work/ sidecar. Needed because the
 * interesting cases are all failures, and the real repo is (by design) always
 * in the passing state.
 *
 * Tests describe rows, metadata and resources separately, as the registry did
 * before the work list moved to TASKS.md. The fixture renders them the way the
 * real repo now stores them: a row's `requires` become `after:`/`needs:` on its
 * task, and resources become `#resource` tasks.
 */
export class WorkFixture {
  constructor() {
    this.root = mkdtempSync(join(tmpdir(), "work-fixture-"));
    mkdirSync(join(this.root, "work"), { recursive: true });
    this.git("init", "-q", ".");
    this.git("config", "user.email", "fixture@example.com");
    this.git("config", "user.name", "fixture");
    /** @type {Record<string, { status: string; title?: string }>} */
    this.rows = {};
    /** @type {Record<string, any>} */
    this.items = {};
    /** @type {Record<string, { available: boolean; note?: string }>} */
    this.declared = {};
    for (const ledger of LEDGERS) this.write(ledger, emptyLedger());
    this.render();
  }

  /** @param {...string} args */
  git(...args) {
    // Isolate from the host gitconfig. Cloud/agent machines often enable
    // commit.gpgsign and core.fsmonitor globally; either one can hang a
    // throwaway `git commit` long enough to trip Vitest's 10s hookTimeout.
    return spawnSync("git", ["-c", "commit.gpgsign=false", ...args], {
      cwd: this.root,
      encoding: "utf8",
      env: {
        ...process.env,
        GIT_CONFIG_GLOBAL: "/dev/null",
        GIT_CONFIG_SYSTEM: "/dev/null",
        GIT_CONFIG_NOSYSTEM: "1",
        GIT_TERMINAL_PROMPT: "0",
      },
    });
  }

  /** @param {string} rel @param {string} text */
  write(rel, text) {
    writeFileSync(join(this.root, rel), text);
  }

  /** @param {string} message */
  commit(message = "fixture") {
    this.git("add", "-A");
    this.git("commit", "-q", "-m", message);
    return this.git("rev-parse", "HEAD").stdout.trim();
  }

  /**
   * Open work, as tasks in TASKS.md. Rows for a ledger file go into its table.
   * @param {Record<string, { status: string; title?: string }>} rows
   * @param {string} [file]
   */
  registers(rows, file = "TASKS.md") {
    if (LEDGERS.includes(file)) {
      this.write(file, ledger(rows));
      return;
    }
    this.rows = rows;
    this.render();
  }

  /** @param {Record<string, any>} items */
  metadata(items) {
    this.items = items;
    this.render();
  }

  /** @param {Record<string, { available: boolean; note?: string }>} resources */
  resources(resources) {
    this.declared = resources;
    this.render();
  }

  /** Write TASKS.md and work/metadata.json from the current rows, items and resources. */
  render() {
    /** @type {Record<string, any>} */
    const stored = {};
    for (const [id, entry] of Object.entries(this.items)) {
      // A task's requires live in TASKS.md; only ledger items keep them here.
      const rest = { ...entry };
      delete rest.requires;
      stored[id] = id in this.rows ? rest : entry;
    }
    this.write(
      "work/metadata.json",
      `${JSON.stringify({ version: 1, items: stored }, null, 2)}\n`,
    );
    this.write("TASKS.md", tasks(this.rows, this.items, this.declared));
  }

  /** @param {object[]} events */
  journal(events) {
    this.write(
      "work/history.jsonl",
      events.map((event) => `${JSON.stringify(event)}\n`).join(""),
    );
  }

  cleanup() {
    rmSync(this.root, { recursive: true, force: true });
  }
}

const LEDGERS = [
  "STATUS-COMPLETE.md",
  "STATUS-COMPLETE-PHASES.md",
  "STATUS-COMPLETE-PIPELINE.md",
  "STATUS-COMPLETE-APPS.md",
];

/** @returns {string} */
function emptyLedger() {
  return "# Fixture\n\n| ID  | Status | Item | Evidence | Verify |\n| --- | ------ | ---- | -------- | ------ |\n";
}

/**
 * @param {Record<string, { status: string; title?: string }>} rows
 * @returns {string}
 */
function ledger(rows) {
  const lines = [
    "# Fixture",
    "",
    "| ID  | Status | Item | Evidence | Verify |",
    "| --- | ------ | ---- | -------- | ------ |",
  ];
  for (const [id, row] of Object.entries(rows)) {
    lines.push(`| ${id} | ${row.status} | ${row.title ?? id} | — | \`true\` |`);
  }
  return `${lines.join("\n")}\n`;
}

const BOX = { done: "x", "in-progress": "/", cancelled: "-" };

/**
 * @param {Record<string, { status: string; title?: string }>} rows
 * @param {Record<string, any>} items
 * @param {Record<string, { available: boolean; note?: string }>} declared
 * @returns {string}
 */
function tasks(rows, items, declared) {
  const lines = ["# Fixture: work", "", "## Backlog", ""];
  for (const [id, row] of Object.entries(rows)) {
    const requires = items[id]?.requires ?? [];
    const after = requires.filter((ref) => !ref.startsWith("res:"));
    const needs = requires
      .filter((ref) => ref.startsWith("res:"))
      .map((ref) => ref.slice(4));
    const fields = [`^${id}`];
    if (after.length) fields.push(`after:${after.join(",")}`);
    if (needs.length) fields.push(`needs:${needs.join(",")}`);
    if (row.status === "planned" || row.status === "deferred") {
      fields.push(`#${row.status}`);
    }
    const box = BOX[row.status] ?? " ";
    lines.push(`- [${box}] ${row.title ?? id} ${fields.join(" ")}`);
  }
  lines.push("", "## Resources", "");
  for (const [token, resource] of Object.entries(declared)) {
    const box = resource.available === true ? "x" : " ";
    lines.push(
      `- [${box}] ${resource.note ?? token} ^res-${token} gives:${token} #resource`,
    );
  }
  return `${lines.join("\n")}\n`;
}

/**
 * @param {Partial<{ type: string; requires: string[]; verify: string; added: string }>} overrides
 * @returns {object}
 */
export function meta(overrides = {}) {
  return {
    type: "feature",
    requires: [],
    verify: "true",
    added: "2026-01-01",
    ...overrides,
  };
}
