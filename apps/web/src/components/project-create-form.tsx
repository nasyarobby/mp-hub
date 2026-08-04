import { FormEvent, useState } from 'react';
import { Button, Input, Modal, useOverlayState } from '@heroui/react';
import { PlusIcon } from '@heroicons/react/24/outline';
import slugify from 'slug';
import { api } from '../lib/api.js';

type Props = {
  onCreated: () => void;
};

export function ProjectCreateModal({ onCreated }: Props) {
  const form = useProjectCreateForm(onCreated);

  return (
    <Modal state={form.state}>
      <Button variant="primary">
        <PlusIcon className="h-4 w-4" />
        Create project
      </Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog>
            {({ close }) => (
              <ProjectCreateDialogForm form={form} onCancel={close} />
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

type CreateFormState = ReturnType<typeof useProjectCreateForm>;

function useProjectCreateForm(onCreated: () => void) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function resetForm() {
    setTitle('');
    setSlug('');
    setError(null);
    setBusy(false);
  }

  const state = useOverlayState({
    onOpenChange: (isOpen) => {
      if (!isOpen) resetForm();
    },
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const body: { title: string; slug?: string } = {
        title: title.trim(),
      };
      if (slug.trim()) body.slug = slug.trim();
      await api('/api/projects', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      resetForm();
      state.close();
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
      setBusy(false);
    }
  }

  return {
    state,
    title,
    setTitle,
    slug,
    setSlug,
    error,
    busy,
    submit,
    derivedSlug: slugify(title),
    slugPreview: slug.trim() || slugify(title),
  };
}

function ProjectCreateDialogForm({
  form,
  onCancel,
}: {
  form: CreateFormState;
  onCancel: () => void;
}) {
  return (
    <form onSubmit={(e) => void form.submit(e)} className="flex flex-col">
      <Modal.CloseTrigger />
      <Modal.Header>
        <Modal.Heading>Create project</Modal.Heading>
      </Modal.Header>
      <Modal.Body className="grid gap-3">
        <label className="grid gap-1 text-sm">
          Title
          <Input
            value={form.title}
            onChange={(e) => form.setTitle(e.target.value)}
            placeholder="My project"
            required
            autoFocus
          />
        </label>
        <SlugField form={form} />
        {form.error && <p className="text-sm text-danger">{form.error}</p>}
      </Modal.Body>
      <Modal.Footer className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onPress={onCancel}
          isDisabled={form.busy}
        >
          Cancel
        </Button>
        <Button type="submit" variant="primary" isDisabled={form.busy}>
          Create
        </Button>
      </Modal.Footer>
    </form>
  );
}

function SlugField({ form }: { form: CreateFormState }) {
  return (
    <label className="grid gap-1 text-sm">
      Slug
      <Input
        value={form.slug}
        onChange={(e) => form.setSlug(e.target.value)}
        placeholder={form.derivedSlug || 'auto-from-title'}
      />
      <span className="text-xs text-muted">
        Optional. Empty uses:{' '}
        <code className="rounded bg-default px-1">
          {form.slugPreview || '—'}
        </code>
      </span>
    </label>
  );
}
