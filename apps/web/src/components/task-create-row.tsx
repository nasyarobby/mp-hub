import { FormEvent } from 'react';
import { Button, Input } from '@heroui/react';

type Props = {
  title: string;
  setTitle: (v: string) => void;
  onCreate: (e: FormEvent) => Promise<void>;
};

export function TaskCreateRow({ title, setTitle, onCreate }: Props) {
  return (
    <form
      onSubmit={(e) => void onCreate(e)}
      className="flex flex-wrap items-end gap-2"
    >
      <label className="grid min-w-64 flex-1 gap-1 text-sm">
        New task
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </label>
      <Button type="submit" variant="primary">
        Add task
      </Button>
    </form>
  );
}
