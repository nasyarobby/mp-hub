import type { ProjectPriority, ProjectStatus } from '../types/project.types.js';
import type { TaskPriority, TaskStatus } from '../types/task.types.js';
import type { MarkdownSchemaVersion } from '../types/markdown-schema.types.js';

export const MARKDOWN_SCHEMA: MarkdownSchemaVersion = 'mp/v1';

export const TASK_STATUSES: TaskStatus[] = [
  'todo',
  'doing',
  'blocked',
  'done',
];

export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export const PROJECT_STATUSES: ProjectStatus[] = [
  'draft',
  'active',
  'on_hold',
  'done',
  'archived',
];

export const PROJECT_PRIORITIES: ProjectPriority[] = ['low', 'medium', 'high'];

export const PROJECT_MD_FILENAME = 'project.md';
export const TASKS_MD_FILENAME = 'tasks.md';
