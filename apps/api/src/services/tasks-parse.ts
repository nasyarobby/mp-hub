import type { Task, TaskPriority, TaskStatus } from '@mp/shared';
import { TASK_PRIORITIES, TASK_STATUSES } from '@mp/shared';
import { ulid } from 'ulid';

export type TaskGroup = {
  id: string;
  title: string;
  parentGroupId: string | null;
};

export type TaskPlan = {
  groups: TaskGroup[];
  tasks: Task[];
};

export type ParseTaskPlanResult = TaskPlan & {
  /** True when bare checklist lines were turned into tasks (needs rewrite for stable ids). */
  synthesized: boolean;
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

type Section = 'open' | 'done' | 'groups' | 'other';

type Draft = {
  id: string;
  title: string;
  fields: Record<string, string>;
  bodyLines: string[];
  synthesized?: boolean;
};

const CHECKBOX_RE = /^- \[([ xX])\]\s+(.*)$/;

function statusFromBareCheckbox(
  mark: string,
  section: 'open' | 'done',
): TaskStatus {
  const m = mark.toLowerCase();
  if (m === 'x') return 'done';
  if (m === ' ') return 'todo';
  return section === 'done' ? 'done' : 'todo';
}

function parseSection(line: string): Section | null {
  const h2 = line.match(/^##\s+(\S+)\s*$/);
  if (!h2) return null;
  const name = h2[1].toLowerCase();
  if (name === 'open' || name === 'done' || name === 'groups') return name;
  return 'other';
}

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

type ParseState = {
  drafts: Draft[];
  current: Draft | null;
  section: Section;
  synthesized: boolean;
};

function closeDraft(state: ParseState) {
  if (!state.current) return;
  state.drafts.push(state.current);
  state.current = null;
}

function appendHeadedLine(state: ParseState, line: string): boolean {
  const draft = state.current;
  if (!draft) return false;

  const checkbox = line.match(CHECKBOX_RE);
  if (checkbox && !draft.title) {
    draft.title = checkbox[2].trim();
    return true;
  }
  // A later top-level checklist under open/done starts a new bare task.
  if (checkbox && (state.section === 'open' || state.section === 'done')) {
    closeDraft(state);
    return false;
  }

  const field = line.match(/^\s{2}([a-z_]+):\s*(.*)$/);
  if (field) {
    draft.fields[field[1]] = field[2].trim();
    return true;
  }
  if (line.trim() === '' && draft.bodyLines.length === 0) return true;
  draft.bodyLines.push(line.replace(/^\s{2}/, ''));
  return true;
}

function trySynthesizeBare(state: ParseState, line: string) {
  if (state.section !== 'open' && state.section !== 'done') return;
  const bare = line.match(CHECKBOX_RE);
  if (!bare) return;
  const status = statusFromBareCheckbox(bare[1], state.section);
  state.drafts.push({
    id: `tsk_${ulid()}`,
    title: bare[2].trim(),
    fields: { status },
    bodyLines: [],
    synthesized: true,
  });
  state.synthesized = true;
}

function consumeTaskLine(state: ParseState, line: string) {
  const nextSection = parseSection(line);
  if (nextSection) {
    closeDraft(state);
    state.section = nextSection;
    return;
  }
  if (line.startsWith('# ')) {
    closeDraft(state);
    return;
  }
  const heading = line.match(/^###\s+task:(\S+)\s*$/);
  if (heading) {
    closeDraft(state);
    state.current = {
      id: heading[1],
      title: '',
      fields: {},
      bodyLines: [],
    };
    return;
  }
  if (appendHeadedLine(state, line)) return;
  trySynthesizeBare(state, line);
}

export function parseTaskPlanMarkdown(markdown: string): ParseTaskPlanResult {
  const state: ParseState = {
    drafts: [],
    current: null,
    section: 'other',
    synthesized: false,
  };
  for (const line of markdown.split(/\r?\n/)) {
    consumeTaskLine(state, line);
  }
  closeDraft(state);
  return {
    groups: parseGroupsMarkdown(markdown),
    tasks: state.drafts.map(draftToTask),
    synthesized: state.synthesized,
  };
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
