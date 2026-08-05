import { TASKS_MD_FILENAME } from '@mp/shared';
import { readWorkingFile, writeWorkingFile } from './git-repo.js';
import {
  parseTaskPlanMarkdown,
  type TaskPlan,
} from './tasks-parse.js';
import { serializeTaskPlanMarkdown } from './tasks-serialize.js';

export async function loadTaskPlan(
  projectId: string,
  repoPath: string,
): Promise<TaskPlan> {
  const md = await readWorkingFile(repoPath, TASKS_MD_FILENAME);
  const { groups, tasks, synthesized } = parseTaskPlanMarkdown(md);
  const plan: TaskPlan = { groups, tasks };
  if (synthesized) {
    await saveTaskPlan(projectId, repoPath, plan);
  }
  return plan;
}

export async function saveTaskPlan(
  projectId: string,
  repoPath: string,
  plan: TaskPlan,
): Promise<void> {
  const md = serializeTaskPlanMarkdown(projectId, plan);
  await writeWorkingFile(repoPath, TASKS_MD_FILENAME, md);
}
