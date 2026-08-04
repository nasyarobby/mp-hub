import type { Task, TaskPriority, TaskStatus } from '@mp/shared';
import { TASK_PRIORITIES, TASK_STATUSES } from '@mp/shared';

function splitCsv(value: string | undefined): string[] {
  if (!value || !value.trim()) return [];
  return [...new Set(value.split(',').map((s) => s.trim()).filter(Boolean))];
}

function parseStatus(value: string | undefined): TaskStatus {
  if (value && (TASK_STATUSES as string[]).includes(value)) {
    return value as TaskStatus;
  }
  return 'todo';
}

function parsePriority(value: string | undefined): TaskPriority {
  if (value && (TASK_PRIORITIES as string[]).includes(value)) {
    return value as TaskPriority;
  }
  return 'medium';
}

type Draft = {
  id: string;
  title: string;
  fields: Record<string, string>;
  bodyLines: string[];
};

export function parseTasksMarkdown(markdown: string): Task[] {
  const lines = markdown.split(/\r?\n/);
  const drafts: Draft[] = [];
  let current: Draft | null = null;

  for (const line of lines) {
    const heading = line.match(/^###\s+task:(\S+)\s*$/);
    if (heading) {
      if (current) drafts.push(current);
      current = { id: heading[1], title: '', fields: {}, bodyLines: [] };
      continue;
    }
    if (!current) continue;
    const checkbox = line.match(/^- \[[ xX]\]\s+(.*)$/);
    if (checkbox && !current.title) {
      current.title = checkbox[1].trim();
      continue;
    }
    const field = line.match(/^\s{2}([a-z_]+):\s*(.*)$/);
    if (field) {
      current.fields[field[1]] = field[2].trim();
      continue;
    }
    if (line.trim() === '' && current.bodyLines.length === 0) continue;
    if (line.startsWith('## ') || line.startsWith('# ')) {
      drafts.push(current);
      current = null;
      continue;
    }
    current.bodyLines.push(line.replace(/^\s{2}/, ''));
  }
  if (current) drafts.push(current);
  return drafts.map(draftToTask);
}

function draftToTask(draft: Draft): Task {
  const status = parseStatus(draft.fields.status);
  const now = new Date().toISOString();
  return {
    id: draft.id,
    title: draft.title || draft.id,
    status,
    assigneeIds: splitCsv(draft.fields.assignee_ids),
    due: draft.fields.due || null,
    priority: parsePriority(draft.fields.priority),
    labels: splitCsv(draft.fields.labels),
    body: draft.bodyLines.join('\n').trim(),
    createdAt: draft.fields.created_at || now,
    updatedAt: draft.fields.updated_at || now,
    completedAt: draft.fields.completed_at || (status === 'done' ? now : null),
  };
}
