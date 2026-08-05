import {
  Bars3Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import {
  DEPTH_INDENT_PX,
  GROUP_DRAG_TYPE,
  TASK_DRAG_TYPE,
  type TaskPlanTreeNode,
} from './project-tasks-gantt-model.js';
import { IconButton } from './project-tasks-gantt-chrome.js';

export type GanttTreeHandlers = {
  onToggleCollapsed: (groupId: string) => void;
  onCreateGroup: (parentGroupId: string | null) => Promise<void>;
  onRenameGroup: (groupId: string, currentTitle: string) => Promise<void>;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onMoveGroup: (groupId: string, parentGroupId: string | null) => Promise<void>;
  onMoveTaskToGroup: (taskId: string, groupId: string | null) => Promise<void>;
  onEditTask: (taskId: string) => Promise<void>;
  onDeleteTask: (taskId: string, title: string) => Promise<void>;
};

type LabelProps = GanttTreeHandlers & {
  node: TaskPlanTreeNode;
  depth: number;
  organizing: boolean;
  collapsedIds: Record<string, boolean>;
  isGroup: boolean;
  isRoot: boolean;
  groupSpan: { startDate: string; endDate: string } | null;
};

export function GanttLabelCell(props: LabelProps) {
  return (
    <div
      className="flex min-w-0 items-center gap-1.5"
      style={{ paddingLeft: props.depth * DEPTH_INDENT_PX }}
    >
      <CollapseControl {...props} />
      <DragHandles {...props} />
      {props.isGroup && (
        <FolderIcon className="h-4 w-4 shrink-0 text-foreground" aria-hidden />
      )}
      <TitleBlock {...props} />
      {props.organizing && props.isGroup && <GroupOrganizeActions {...props} />}
      {props.organizing && props.node.kind === 'task' && (
        <TaskOrganizeActions
          taskId={props.node.id}
          title={props.node.title}
          onEditTask={props.onEditTask}
          onDeleteTask={props.onDeleteTask}
        />
      )}
    </div>
  );
}

function CollapseControl(props: LabelProps) {
  if (!props.isGroup) {
    return <span className="inline-flex h-5 w-5 shrink-0" aria-hidden />;
  }
  const hasChildren =
    props.node.kind === 'group' && props.node.children.length > 0;
  if (!hasChildren) {
    return <span className="inline-flex h-5 w-5 shrink-0" aria-hidden />;
  }
  const isCollapsed = Boolean(props.collapsedIds[props.node.id]);
  return (
    <button
      type="button"
      title={isCollapsed ? 'Expand group' : 'Collapse group'}
      aria-label={isCollapsed ? 'Expand group' : 'Collapse group'}
      aria-expanded={!isCollapsed}
      onClick={() => props.onToggleCollapsed(props.node.id)}
      className="inline-flex shrink-0 items-center justify-center rounded p-0.5 text-muted hover:bg-default/5 hover:text-foreground"
    >
      {isCollapsed ? (
        <ChevronRightIcon className="h-4 w-4" />
      ) : (
        <ChevronDownIcon className="h-4 w-4" />
      )}
    </button>
  );
}

function DragHandles(props: LabelProps) {
  if (!props.organizing) return null;
  if (props.isGroup && !props.isRoot) {
    return (
      <span
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(GROUP_DRAG_TYPE, props.node.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        className="inline-flex shrink-0 cursor-grab items-center rounded border border-separator bg-surface p-0.5 text-muted active:cursor-grabbing"
        title="Drag to move group"
        aria-label="Drag to move group"
      >
        <Bars3Icon className="h-4 w-4" />
      </span>
    );
  }
  if (props.node.kind === 'task') {
    return (
      <span
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(TASK_DRAG_TYPE, props.node.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        className="inline-flex shrink-0 cursor-grab items-center rounded border border-separator bg-surface p-0.5 text-muted active:cursor-grabbing"
        title="Drag to move task to another group"
        aria-label="Drag to move task to another group"
      >
        <Bars3Icon className="h-4 w-4" />
      </span>
    );
  }
  return null;
}

function TitleBlock(props: LabelProps) {
  return (
    <div
      className={[
        'min-w-0 truncate',
        props.isGroup ? 'font-medium text-foreground' : 'text-sm text-muted',
      ].join(' ')}
    >
      {props.node.title}
      {props.node.kind === 'task' && props.node.startDate && props.node.endDate && (
        <span className="ml-2 text-xs text-muted">
          {props.node.startDate} → {props.node.endDate}
        </span>
      )}
      {props.isGroup && props.groupSpan && (
        <span className="ml-2 text-xs text-muted">
          {props.groupSpan.startDate} → {props.groupSpan.endDate}
        </span>
      )}
    </div>
  );
}

function GroupOrganizeActions(props: LabelProps) {
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1">
      <IconButton
        label="Add subgroup"
        onClick={() => void props.onCreateGroup(props.isRoot ? null : props.node.id)}
      >
        <PlusIcon className="h-3.5 w-3.5" />
      </IconButton>
      {!props.isRoot && (
        <>
          <IconButton
            label="Rename group"
            onClick={() => void props.onRenameGroup(props.node.id, props.node.title)}
          >
            <PencilSquareIcon className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            label="Delete group"
            danger
            onClick={() => void props.onDeleteGroup(props.node.id)}
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </IconButton>
        </>
      )}
    </div>
  );
}

function TaskOrganizeActions(props: {
  taskId: string;
  title: string;
  onEditTask: (taskId: string) => Promise<void>;
  onDeleteTask: (taskId: string, title: string) => Promise<void>;
}) {
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1">
      <IconButton label="Edit task" onClick={() => void props.onEditTask(props.taskId)}>
        <PencilSquareIcon className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton
        label="Delete task"
        danger
        onClick={() => void props.onDeleteTask(props.taskId, props.title)}
      >
        <TrashIcon className="h-3.5 w-3.5" />
      </IconButton>
    </div>
  );
}
