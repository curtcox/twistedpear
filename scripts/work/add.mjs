#!/usr/bin/env node
import { repoRoot } from "../doc-audit/repo-root.mjs";
import {
  TYPES,
  loadMetadata,
  loadResources,
  loadWork,
  saveMetadata,
} from "./lib.mjs";
import { TASKS_FILE, editTasks } from "../doc-audit/tasklines.mjs";
import { appendEvent } from "./journal.mjs";
import { listFlag, parseFlags } from "./render.mjs";

const DEFAULT_SECTION = "Backlog";

const USAGE = `
npm run work:add -- --id=<ID> --type=<${TYPES.join("|")}> --title="<what>" [options]

  --verify="<command>"   command that proves the work is done (required)
  --requires=A,res:b     prerequisites: task names (written as after:) and/or
                         res: resource tokens (written as needs:)
  --section=<heading>    section of ${TASKS_FILE} (default "${DEFAULT_SECTION}")
  --evidence="<text>"    initial evidence, as a note on the task
  --notes="<text>"       free-form note stored in work/metadata.json
  --unattended           this is a wait (a soak); work:next starts it, then names the hands-on item
`;

/**
 * Refuse flags that could never make a valid item. Both halves of the derived
 * namespace are closed here as well as in validate.mjs, so the refusal arrives
 * when the command is typed rather than at the next work:check with a
 * half-written entry already on disk.
 * @param {Record<string, string | boolean>} flags
 * @param {{ id: string; type: string; title: string; verify: string }} values
 */
function refuseBadFlags(flags, { id, type, title, verify }) {
  if (!id) throw new Error("--id is required");
  if (flags.register !== undefined) {
    throw new Error(
      `--register is gone: all open work is in ${TASKS_FILE}; pick a heading with --section`,
    );
  }
  if (id.startsWith("GATE-")) {
    throw new Error(
      "GATE-* ids are derived from checks.json — a red gate is tracked by fixing it, not by filing a row",
    );
  }
  if (type === "broken-gate") {
    throw new Error(
      "broken-gate is derived from checks.json and cannot be assigned by hand",
    );
  }
  if (!TYPES.includes(type)) {
    throw new Error(`--type must be one of ${TYPES.join(", ")}`);
  }
  if (!title) throw new Error("--title is required");
  if (!verify) {
    throw new Error(
      "--verify is required — work:done will refuse to close an item with no way to check it",
    );
  }
}

/**
 * @param {string[]} requires
 * @param {Map<string, unknown>} index
 * @param {Record<string, unknown>} resources
 */
function refuseUnknownPrerequisites(requires, index, resources) {
  for (const ref of requires) {
    if (!ref.startsWith("res:")) {
      if (!index.has(ref))
        throw new Error(`prerequisite ${ref} does not exist`);
      continue;
    }
    const token = ref.slice(4);
    if (!resources[token]) {
      throw new Error(
        `resource ${token} is not declared — add a #resource task that gives:${token} to ${TASKS_FILE}`,
      );
    }
  }
}

/**
 * `--requires` as Tasklines fields: item ids become after:, res: tokens needs:.
 * @param {string[]} requires
 * @returns {string[]}
 */
function dependencyFields(requires) {
  const after = requires.filter((ref) => !ref.startsWith("res:"));
  const needs = requires
    .filter((ref) => ref.startsWith("res:"))
    .map((ref) => ref.slice(4));
  return [
    ...(after.length ? [`after:${after.join(",")}`] : []),
    ...(needs.length ? [`needs:${needs.join(",")}`] : []),
  ];
}

/**
 * @param {Record<string, string | boolean>} flags
 * @param {string} root
 * @returns {{ id: string; register: string }} register is always TASKS.md
 */
export function addWork(flags, root = repoRoot()) {
  const id = String(flags.id ?? "");
  const type = String(flags.type ?? "");
  const title = String(flags.title ?? "");
  const verify = String(flags.verify ?? "");
  const register = TASKS_FILE;
  const section = String(flags.section ?? DEFAULT_SECTION);
  const requires = listFlag(flags.requires);

  refuseBadFlags(flags, { id, type, title, verify });

  const { index } = loadWork(root);
  if (index.has(id)) {
    const existing = index.get(id);
    throw new Error(
      `${id} already exists in ${existing.file}:${existing.line}`,
    );
  }
  refuseUnknownPrerequisites(requires, index, loadResources(root).resources);

  editTasks(root, [
    "add",
    title,
    ...dependencyFields(requires),
    "--name",
    id,
    "--section",
    section,
  ]);
  if (flags.evidence) {
    editTasks(root, ["note", id, `Evidence: ${String(flags.evidence)}`]);
  }

  const metadata = loadMetadata(root);
  metadata.items[id] = {
    type,
    verify,
    added: new Date().toISOString().slice(0, 10),
    ...(flags.notes ? { notes: String(flags.notes) } : {}),
    ...(flags.unattended === true ? { unattended: true } : {}),
  };
  saveMetadata(metadata, root);

  appendEvent(
    {
      action: "add",
      id,
      to: "open",
      type,
      verify,
      ...(requires.length ? { requires } : {}),
    },
    root,
  );

  return { id, register };
}

function main() {
  const flags = parseFlags(process.argv.slice(2));
  if (flags.help || process.argv.length <= 2) {
    console.log(USAGE.trim());
    return;
  }
  try {
    const { id, register } = addWork(flags);
    console.log(`added ${id} to ${register} (status: open)`);
    console.log(
      "run `npm run work:check` to confirm the registry is consistent",
    );
  } catch (error) {
    console.error(`work:add failed — ${error.message}`);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
