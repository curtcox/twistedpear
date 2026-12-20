#!/usr/bin/env node
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { rootFrom, safeId, soakItems } from "./common.mjs";
import { applicationFingerprint, currentBranch } from "./soak-guard.mjs";
import { TASKS_FILE, editTasks, taskRows } from "../doc-audit/tasklines.mjs";

const defaultRoot = rootFrom(import.meta.url);

/**
 * Provenance for the tree the evidence describes. Without it a pass is a
 * timestamp with nothing to attribute it to, and no later check can tell
 * whether the code it qualified still exists. Absent outside a git checkout
 * (test fixtures), where the fields are simply omitted.
 * @param {string} root
 * @returns {{ branch?: string; revision?: string; applicationDigest?: string }}
 */
function provenance(root) {
  try {
    const fingerprint = applicationFingerprint(root);
    return {
      branch: currentBranch(root),
      revision: fingerprint.head,
      applicationDigest: fingerprint.digest,
    };
  } catch {
    return {};
  }
}

function replaceAtomic(path, text) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, path);
}

/**
 * Note a pass on the task it qualifies, through tasklines so the edit is read
 * back. The task stays open: closing it is work:done's job, which runs the
 * verification and journals the close.
 * @param {string} root
 * @param {{ id?: string; title?: string }} target
 * @param {string} evidencePath
 */
function notePass(root, target, evidencePath) {
  const tasks = taskRows(
    readFileSync(join(root, TASKS_FILE), "utf8"),
    TASKS_FILE,
  );
  const task = tasks.find((row) =>
    target.id ? row.id === target.id : row.title === target.title,
  );
  if (!task || task.status === "done")
    throw new Error(
      `could not find an open task for ${target.id ?? target.title} in ${TASKS_FILE}`,
    );
  editTasks(root, ["note", task.id, `Passed: [evidence](${evidencePath})`]);
}

export function record({
  root = defaultRoot,
  id,
  status,
  log,
  note = "",
  at = new Date().toISOString(),
}) {
  if (!["started", "passed", "failed"].includes(status))
    throw new Error("status must be started, passed, or failed");
  if (!log && status !== "started")
    throw new Error("--log is required for passed or failed evidence");
  const generatedLog = join(
    root,
    "release/evidence-logs",
    `${safeId(id)}-started.log`,
  );
  if (!log)
    replaceAtomic(
      generatedLog,
      `[release] id: ${id}\n[release] status: started\n[release] at: ${at}\n[release] note: ${note}\n`,
    );
  const absoluteLog = log ? resolve(root, log) : generatedLog;
  if (!existsSync(absoluteLog))
    throw new Error(`evidence log does not exist: ${absoluteLog}`);
  const logText = readFileSync(absoluteLog, "utf8");
  if (
    status === "passed" &&
    /\[mac-validation\] exit: (?!0\s*$)/m.test(logText)
  )
    throw new Error("refusing to record a failed validation log as passed");
  const filename = `${safeId(id)}.json`;
  const evidenceFile = join(root, "release/evidence", filename);
  const recordValue = {
    schema: "twistedpear.release-evidence-v1",
    id,
    status,
    at,
    log: relative(root, absoluteLog),
    note,
    ...provenance(root),
  };
  replaceAtomic(evidenceFile, `${JSON.stringify(recordValue, null, 2)}\n`);
  if (status !== "passed") return evidenceFile;

  const completePath = join(root, "STATUS-COMPLETE.md");
  let complete = readFileSync(completePath, "utf8");
  if (!complete.includes("## Release evidence log"))
    complete +=
      "\n## Release evidence log\n\n| ID | Completed | Evidence | Note |\n|---|---|---|---|\n";
  if (!complete.includes(`| ${id} |`))
    complete += `| ${id} | ${at} | [record](release/evidence/${filename}) · [log](${recordValue.log}) | ${note.replaceAll("|", "\\|")} |\n`;
  replaceAtomic(completePath, complete);

  const evidencePath = `release/evidence/${filename}`;
  if (id.startsWith("hardware:H"))
    notePass(root, { id: id.slice("hardware:".length) }, evidencePath);
  else if (id.startsWith("soak:")) {
    const title = soakItems.find(
      ([slug]) => slug === id.slice("soak:".length),
    )?.[1];
    if (title) notePass(root, { title }, evidencePath);
  }
  return evidenceFile;
}

function main(argv = process.argv.slice(2)) {
  const [id] = argv;
  if (!id)
    throw new Error(
      "usage: release:record <id> --status <started|passed|failed> [--log <path>] [--note text]",
    );
  const value = (flag) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  console.log(
    record({
      id,
      status: value("--status"),
      log: value("--log"),
      note: value("--note") ?? "",
      root: value("--root") ?? defaultRoot,
    }),
  );
}

if (import.meta.url === new URL(`file://${process.argv[1]}`).href) main();
