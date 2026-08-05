import { useEffect, useState } from 'react';
import type { Task } from '@mp/shared';
import { api } from './api.js';
import { makeGanttMutations } from './gantt-mutations.js';
import type {
  TaskPlanResponse,
  TaskPlanTreeGroupNode,
} from '../components/project-tasks-gantt-model.js';

export function useProjectTasksGantt(
  projectId: string,
  dataRevision: number,
  canManage: boolean,
  onTasksChanged?: () => void,
) {
  const [plan, setPlan] = useState<TaskPlanTreeGroupNode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mutationRevision, setMutationRevision] = useState(0);
  const [dragOverGroupId, setDragOverGroupId] = useState<string | null>(null);
  const [organizing, setOrganizing] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  async function bumpAndRefetch() {
    setMutationRevision((n) => n + 1);
    onTasksChanged?.();
  }

  useGanttPlanLoad(projectId, dataRevision, mutationRevision, setPlan, setError);
  useEffect(() => {
    if (!canManage) setOrganizing(false);
  }, [canManage]);

  return {
    plan,
    error,
    dragOverGroupId,
    setDragOverGroupId,
    organizing: canManage && organizing,
    setOrganizing,
    collapsedIds,
    editingTask,
    setEditingTask,
    toggleCollapsed: (groupId: string) => {
      setCollapsedIds((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
    },
    ...makeGanttMutations(projectId, bumpAndRefetch, setError, setEditingTask),
  };
}

function useGanttPlanLoad(
  projectId: string,
  dataRevision: number,
  mutationRevision: number,
  setPlan: (plan: TaskPlanTreeGroupNode | null) => void,
  setError: (error: string | null) => void,
) {
  useEffect(() => {
    let cancelled = false;
    setError(null);
    void api<TaskPlanResponse>(`/api/projects/${projectId}/tasks/plan`)
      .then((data) => {
        if (!cancelled) setPlan(data.root);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load');
        setPlan(null);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, dataRevision, mutationRevision, setPlan, setError]);
}
