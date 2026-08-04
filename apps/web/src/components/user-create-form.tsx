import { FormEvent, useState } from 'react';
import { Button } from '@heroui/react';
import type { CreateUserInput } from '@mp/shared';
import { api } from '../lib/api.js';
import { UserFormFields } from './user-form-fields.js';

type Props = {
  onCreated: () => void;
  onError: (message: string | null) => void;
};

export function UserCreateForm({ onCreated, onError }: Props) {
  const [form, setForm] = useState<CreateUserInput>({
    username: '',
    email: '',
    password: '',
    globalRole: 'user',
  });

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    onError(null);
    try {
      await api('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ username: '', email: '', password: '', globalRole: 'user' });
      onCreated();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Create failed');
    }
  }

  return (
    <form
      onSubmit={(e) => void onCreate(e)}
      className="grid gap-3 rounded-xl border border-separator bg-surface/70 p-4 md:grid-cols-2"
    >
      <UserFormFields form={form} setForm={setForm} />
      <Button type="submit" variant="primary" className="md:col-span-2">
        Create user
      </Button>
    </form>
  );
}
