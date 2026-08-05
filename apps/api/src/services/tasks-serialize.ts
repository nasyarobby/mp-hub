import type { Task } from '@mp/shared';
import { MARKDOWN_SCHEMA } from '@mp/shared';

import type { TaskGroup, TaskPlan } from './tasks-parse.js';

function joinCsv(values: string[]): string {
  return values.join(', ');
}

function renderTask(task: Task): string {
  const checked = task.status === 'done' ? 'x' : ' ';
  const lines = [
    `### task:${task.id}`,
    `- [${checked}] ${task.title}`,
    `  status: ${task.status}`,
    `  assignee_ids: ${joinCsv(task.assigneeIds)}`,
    `  due: ${task.due ?? ''}`,
    `  group_id: ${task.groupId ?? ''}`,
    `  start_date: ${task.startDate ?? ''}`,
    `  end_date: ${task.endDate ?? ''}`,
    `  priority: ${task.priority}`,
    `  labels: ${joinCsv(task.labels)}`,
    `  created_at: ${task.createdAt}`,
    `  updated_at: ${task.updatedAt}`,
  ];
  if (task.completedAt) {
    lines.push(`  completed_at: ${task.completedAt}`);
  }
  if (task.body.trim()) {
    lines.push('');
    for (const line of task.body.split('\n')) {
      lines.push(`  ${line}`);
    }
  }
  lines.push('');
  return lines.join('\n');
}

function renderGroup(group: TaskGroup): string {
  const lines = [
    `### group:${group.id}`,
    `  title: ${group.title}`,
    `  parent_group_id: ${group.parentGroupId ?? ''}`,
    '',
  ];
  return lines.join('\n');
}

export function serializeTaskPlanMarkdown(
  projectId: string,
  plan: TaskPlan,
): string {
  const open = plan.tasks.filter((t) => t.status !== 'done');
  const done = plan.tasks.filter((t) => t.status === 'done');

  const parts = [
    '---',
    `schema: ${MARKDOWN_SCHEMA}`,
    `project_id: ${projectId}`,
    '---',
    '',
    '# Tasks',
    '',
    '## groups',
    '',
    ...plan.groups.map(renderGroup),
    '## open',
    '',
    ...open.map(renderTask),
    '## done',
    '',
    ...done.map(renderTask),
  ];
  return parts.join('\n');
}

export function serializeTasksMarkdown(
  projectId: string,
  tasks: Task[],
): string {
  return serializeTaskPlanMarkdown(projectId, { groups: [], tasks });
}
