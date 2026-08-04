import { FormEvent, useState } from 'react';
import { Button, Input } from '@heroui/react';
import { PlusIcon } from '@heroicons/react/24/outline';
import { api } from '../lib/api.js';

type Props = {
  onCreated: () => void;
  onError: (message: string | null) => void;
};

export function ProjectCreateForm({ onCreated, onError }: Props) {
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    onError(null);
    try {
      await api('/api/projects', {
        method: 'POST',
        body: JSON.stringify({ slug, title }),
      });
      setSlug('');
      setTitle('');
      onCreated();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Create failed');
    }
  }

  return (
    <form
      onSubmit={(e) => void onCreate(e)}
      className="grid gap-3 rounded-xl border border-black/10 bg-white/70 p-4 md:grid-cols-[1fr_1fr_auto]"
    >
      <label className="grid gap-1 text-sm">
        Slug
        <Input value={slug} onChange={(e) => setSlug(e.target.value)} required />
      </label>
      <label className="grid gap-1 text-sm">
        Title
        <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <Button type="submit" variant="primary" className="self-end">
        <PlusIcon className="h-4 w-4" />
        Create
      </Button>
    </form>
  );
}
