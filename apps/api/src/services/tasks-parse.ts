import type { Task, TaskPriority, TaskStatus } from '@mp/shared';
import { TASK_PRIORITIES, TASK_STATUSES } from '@mp/shared';

export type TaskGroup = {
  id: string;
  title: string;
  parentGroupId: string | null;
};

export type TaskPlan = {
  groups: TaskGroup[];
  tasks: Task[];
};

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

function parseGroupsMarkdown(markdown: string): TaskGroup[] {
  const lines = markdown.split(/\r?\n/);
  const groups: TaskGroup[] = [];

  let current:
    | (Pick<TaskGroup, 'id'> & {
        title: string;
        parentGroupId: string | null;
      })
    | null = null;

  function closeCurrent() {
    if (!current) return;
    groups.push({
      id: current.id,
      title: current.title || current.id,
      parentGroupId: current.parentGroupId,
    });
    current = null;
  }

  for (const line of lines) {
    const groupHeading = line.match(/^###\s+group:(\S+)\s*$/);
    if (groupHeading) {
      closeCurrent();
      current = { id: groupHeading[1], title: '', parentGroupId: null };
      continue;
    }

    // Don't attempt to parse task blocks as group metadata.
    if (line.match(/^###\s+task:(\S+)\s*$/)) {
      closeCurrent();
      continue;
    }

    if (!current) continue;

    // End group blocks when we enter other top-level sections.
    if (line.startsWith('## ') || line.startsWith('# ')) {
      closeCurrent();
      continue;
    }

    const field = line.match(/^\s{2}([a-z_]+):\s*(.*)$/);
    if (!field) continue;

    const key = field[1];
    const value = field[2].trim();

    if (key === 'title') {
      current.title = value;
    } else if (key === 'parent_group_id' || key === 'parent_id') {
      current.parentGroupId = value ? value : null;
    }
  }

  closeCurrent();
  return groups;
}

export function parseTasksMarkdown(markdown: string): Task[] {
  return parseTaskPlanMarkdown(markdown).tasks;
}

export function parseTaskPlanMarkdown(markdown: string): TaskPlan {
  const lines = markdown.split(/\r?\n/);
  const drafts: Draft[] = [];
  let current: Draft | null = null;

  const groups = parseGroupsMarkdown(markdown);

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

  const tasks = drafts.map(draftToTask);
  return { groups, tasks };
}

function draftToTask(draft: Draft): Task {
  const status = parseStatus(draft.fields.status);
  const now = new Date().toISOString();
  const groupId = draft.fields.group_id?.trim() || null;
  const startDate = draft.fields.start_date?.trim() || null;
  const endDate = draft.fields.end_date?.trim() || null;
  return {
    id: draft.id,
    title: draft.title || draft.id,
    status,
    assigneeIds: splitCsv(draft.fields.assignee_ids),
    due: draft.fields.due || null,
    groupId,
    startDate,
    endDate,
    priority: parsePriority(draft.fields.priority),
    labels: splitCsv(draft.fields.labels),
    body: draft.bodyLines.join('\n').trim(),
    createdAt: draft.fields.created_at || now,
    updatedAt: draft.fields.updated_at || now,
    completedAt: draft.fields.completed_at || (status === 'done' ? now : null),
  };
}
