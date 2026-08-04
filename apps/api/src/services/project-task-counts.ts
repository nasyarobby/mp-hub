import type { Project, ProjectListItem, ProjectTaskCounts, Task } from '@mp/shared';
import { listProjectTasks } from './tasks-service.js';

export function emptyTaskCounts(): ProjectTaskCounts {
  return { total: 0, todo: 0, doing: 0, blocked: 0, done: 0 };
}

export function countTasksByStatus(tasks: Task[]): ProjectTaskCounts {
  const counts = emptyTaskCounts();
  for (const task of tasks) {
    counts.total += 1;
    counts[task.status] += 1;
  }
  return counts;
}

export async function enrichProjectsWithTaskCounts(
  projects: Project[],
): Promise<ProjectListItem[]> {
  return Promise.all(
    projects.map(async (project) => {
      try {
        const tasks = await listProjectTasks(project.id, project.repoPath);
        return { ...project, taskCounts: countTasksByStatus(tasks) };
      } catch {
        return { ...project, taskCounts: emptyTaskCounts() };
      }
    }),
  );
}
