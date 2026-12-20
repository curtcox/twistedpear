import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { tasklines } from "todo/src/formats/markdown/flavors.js";
import { finishModel } from "todo/src/model/task.js";
import { analyze } from "todo/src/analyze/index.js";

/**
 * TASKS.md is the work list, in Tasklines (github:curtcox/todo, pinned in
 * package.json). This module is the only place that reads it as tasks or writes
 * it: register rows, resources and edits all come through here, so the mapping
 * between Tasklines and the work registry is stated once.
 *
 * Reading uses the pinned package's synchronous parser, because the registry is
 * loaded synchronously everywhere. Writing goes through its command line, which
 * reads every edit back and refuses one that changes anything else.
 */

/** Files in Tasklines format. TASKS-done.md exists once `tasklines archive` has run. */
export const TASKLINES_FILES = ["TASKS.md", "TASKS-done.md"];

/** The file new work is added to and edits are made in. */
export const TASKS_FILE = TASKLINES_FILES[0];

/** Tag that makes a task a resource (it `gives:` a capability) rather than a work item. */
const RESOURCE_TAG = "resource";

/**
 * Tasklines box → registry status. An open box becomes `planned` or `deferred`
 * when tagged so, because Tasklines has no state for either.
 */
const STATUS_BY_BOX = {
  done: "done",
  cancelled: "cancelled",
  active: "in-progress",
};
const STATUS_TAGS = ["planned", "deferred"];

/**
 * @param {string} file
 * @returns {boolean}
 */
export function isTasklinesFile(file) {
  return TASKLINES_FILES.includes(file);
}

/**
 * @param {string} text
 * @param {string} [today] YYYY-MM-DD
 */
export function parseTasks(text, today = "1970-01-01") {
  return analyze(finishModel(tasklines(text)), today);
}

/**
 * @param {{ status: string; tags: string[] }} task
 * @returns {string}
 */
function statusOf(task) {
  if (STATUS_BY_BOX[task.status]) return STATUS_BY_BOX[task.status];
  return STATUS_TAGS.find((tag) => task.tags.includes(tag)) ?? "open";
}

/**
 * Named tasks are register rows; resource tasks and unnamed tasks are not.
 * `requires` is the task's `after:` names plus its `needs:` as `res:` tokens,
 * the same shape work/metadata.json used before dependencies moved here.
 * @param {string} text
 * @param {string} file
 * @returns {{ id: string; status: string; file: string; line: number; title: string; requires: string[] }[]}
 */
export function taskRows(text, file) {
  const { tasks } = parseTasks(text);
  const keyById = new Map(tasks.map((task) => [task.id, task.key]));
  return tasks
    .filter((task) => task.key && !task.tags.includes(RESOURCE_TAG))
    .map((task) => ({
      id: task.key,
      status: statusOf(task),
      file,
      line: task.source.line,
      title: task.title,
      requires: [
        ...task.dependsOn.map((dep) => keyById.get(dep.id) ?? dep.id),
        ...task.needs.map((name) => `res:${name}`),
      ],
    }));
}

/**
 * Resources are `#resource` tasks: the capability they give is the token tasks
 * `needs:`, and a ticked box means it is available.
 * @param {string} text
 * @returns {Record<string, { available: boolean; note: string; task: string; line: number }>}
 */
export function taskResources(text) {
  /** @type {Record<string, { available: boolean; note: string; task: string; line: number }>} */
  const resources = {};
  for (const task of parseTasks(text).tasks) {
    if (!task.tags.includes(RESOURCE_TAG)) continue;
    for (const token of task.gives) {
      resources[token] = {
        available: task.status === "done",
        note: task.title,
        task: task.key ?? "",
        line: task.source.line,
      };
    }
  }
  return resources;
}

/**
 * Problems `tasklines check --strict` would report, as `FILE:LINE: message`.
 * @param {string} text
 * @param {string} file
 * @returns {string[]}
 */
export function taskProblems(text, file) {
  return parseTasks(text)
    .diagnostics.filter(
      (d) => d.severity === "error" || d.severity === "warning",
    )
    .map((d) => `${file}:${d.line}: ${d.severity}: ${d.message}`);
}

const CLI = createRequire(import.meta.url).resolve(
  "todo/scripts/tasklines.mjs",
);

/**
 * Run a verified Tasklines edit (`add`, `done`, `note`, …) on a file.
 * @param {string} root
 * @param {string[]} args command and its arguments, without --file
 * @param {string} [file]
 */
export function editTasks(root, args, file = TASKS_FILE) {
  const result = spawnSync(process.execPath, [CLI, ...args, "--file", file], {
    cwd: root,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(
      `tasklines ${args[0]} refused: ${(result.stderr || result.stdout).trim()}`,
    );
  }
  return result.stdout;
}
