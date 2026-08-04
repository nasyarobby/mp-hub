export type TaskStatus = 'todo' | 'doing' | 'blocked' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high';

export type Task = {
  id: string;
  title: string;
  status: TaskStatus;
  assigneeIds: string[];
  due: string | null;
  priority: TaskPriority;
  labels: string[];
  body: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type CreateTaskInput = {
  title: string;
  status?: TaskStatus;
  assigneeIds?: string[];
  due?: string | null;
  priority?: TaskPriority;
  labels?: string[];
  body?: string;
};

export type UpdateTaskInput = {
  title?: string;
  status?: TaskStatus;
  assigneeIds?: string[];
  due?: string | null;
  priority?: TaskPriority;
  labels?: string[];
  body?: string;
};

/** Task ids per status column; every existing task id must appear exactly once. */
export type ReorderTasksInput = {
  columns: Record<TaskStatus, string[]>;
};
