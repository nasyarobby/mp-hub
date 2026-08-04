import { XMarkIcon } from '@heroicons/react/24/outline';
import { Button } from '@heroui/react';
import {
  TASK_FILTERS,
  type TaskFilterId,
} from '../lib/task-board.js';

type Props = {
  active: TaskFilterId[];
  onAdd: (id: TaskFilterId) => void;
  onRemove: (id: TaskFilterId) => void;
};

export function TaskFilters({ active, onAdd, onRemove }: Props) {
  const available = TASK_FILTERS.filter((f) => !active.includes(f.id));
  return (
    <div className="grid gap-2">
      {available.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">Filter</span>
          {available.map((filter) => (
            <Button
              key={filter.id}
              type="button"
              variant="secondary"
              onPress={() => onAdd(filter.id)}
            >
              {filter.label}
            </Button>
          ))}
        </div>
      )}
      {active.length > 0 && <ActiveFilterTags active={active} onRemove={onRemove} />}
    </div>
  );
}

function ActiveFilterTags(props: {
  active: TaskFilterId[];
  onRemove: (id: TaskFilterId) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {props.active.map((id) => {
        const label =
          TASK_FILTERS.find((f) => f.id === id)?.label ?? id;
        return (
          <span
            key={id}
            className="inline-flex items-center gap-1 rounded-md bg-default px-2 py-1 text-xs"
          >
            {label}
            <button
              type="button"
              aria-label={`Remove ${label} filter`}
              className="rounded p-0.5 text-muted hover:text-foreground"
              onClick={() => props.onRemove(id)}
            >
              <XMarkIcon className="h-3.5 w-3.5" />
            </button>
          </span>
        );
      })}
    </div>
  );
}
