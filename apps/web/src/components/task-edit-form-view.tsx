import { FormEvent } from 'react';
import { Button, Modal } from '@heroui/react';
import type { ProjectMember, TaskPriority, TaskStatus } from '@mp/shared';
import { TaskAssigneePicker } from './task-assignee-picker.js';
import { TaskFieldInputs } from './task-field-inputs.js';

type Props = {
  title: string;
  setTitle: (v: string) => void;
  status: TaskStatus;
  setStatus: (v: TaskStatus) => void;
  priority: TaskPriority;
  setPriority: (v: TaskPriority) => void;
  due: string;
  setDue: (v: string) => void;
  groupId: string | null;
  setGroupId: (v: string | null) => void;
  groupOptions: { id: string | null; label: string }[];
  startDate: string;
  setStartDate: (v: string) => void;
  endDate: string;
  setEndDate: (v: string) => void;
  members: ProjectMember[];
  assigneeIds: string[];
  setAssigneeIds: (ids: string[]) => void;
  error: string | null;
  busy: boolean;
  canDelete: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent) => Promise<void>;
  onDelete: () => Promise<void>;
};

export function TaskEditFormView(props: Props) {
  return (
    <form onSubmit={(e) => void props.onSubmit(e)} className="flex flex-col">
      <Modal.CloseTrigger />
      <Modal.Header>
        <Modal.Heading>Edit task</Modal.Heading>
      </Modal.Header>
      <TaskEditFormBody {...props} />
      <TaskEditFormFooter {...props} />
    </form>
  );
}

function TaskEditFormBody(props: Props) {
  return (
    <Modal.Body className="grid gap-3">
      <TaskFieldInputs
        title={props.title}
        setTitle={props.setTitle}
        status={props.status}
        setStatus={props.setStatus}
        priority={props.priority}
        setPriority={props.setPriority}
        due={props.due}
        setDue={props.setDue}
        groupId={props.groupId}
        setGroupId={props.setGroupId}
        groupOptions={props.groupOptions}
        startDate={props.startDate}
        setStartDate={props.setStartDate}
        endDate={props.endDate}
        setEndDate={props.setEndDate}
      />
      <TaskAssigneePicker
        members={props.members}
        assigneeIds={props.assigneeIds}
        onChange={props.setAssigneeIds}
      />
      {props.error && <p className="text-sm text-danger">{props.error}</p>}
    </Modal.Body>
  );
}

function TaskEditFormFooter(props: Props) {
  return (
    <Modal.Footer className="flex justify-between gap-2">
      {props.canDelete ? (
        <Button
          type="button"
          variant="danger"
          onPress={() => void props.onDelete()}
          isDisabled={props.busy}
        >
          Delete
        </Button>
      ) : (
        <span />
      )}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          onPress={props.onClose}
          isDisabled={props.busy}
        >
          Cancel
        </Button>
        <Button type="submit" variant="primary" isDisabled={props.busy}>
          Save
        </Button>
      </div>
    </Modal.Footer>
  );
}
