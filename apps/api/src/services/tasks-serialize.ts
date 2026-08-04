import type { Task } from '@mp/shared';
import { MARKDOWN_SCHEMA } from '@mp/shared';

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

export function serializeTasksMarkdown(
  projectId: string,
  tasks: Task[],
): string {
  const open = tasks.filter((t) => t.status !== 'done');
  const done = tasks.filter((t) => t.status === 'done');
  const parts = [
    '---',
    `schema: ${MARKDOWN_SCHEMA}`,
    `project_id: ${projectId}`,
    '---',
    '',
    '# Tasks',
    '',
    '## open',
    '',
    ...open.map(renderTask),
    '## done',
    '',
    ...done.map(renderTask),
  ];
  return parts.join('\n');
}
