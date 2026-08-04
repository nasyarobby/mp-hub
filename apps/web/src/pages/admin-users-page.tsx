import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import type { User } from '@mp/shared';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { UserCreateForm } from '../components/user-create-form.js';

export function AdminUsersPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (user?.globalRole !== 'admin') return <Navigate to="/" replace />;

  async function load() {
    const data = await api<{ items: User[] }>('/api/admin/users');
    setItems(data.items);
  }

  useEffect(() => {
    void load().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed'),
    );
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Users</h1>
        <p className="text-black/60">Admin user management.</p>
      </div>
      <UserCreateForm onCreated={() => void load()} onError={setError} />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <UserList items={items} />
    </div>
  );
}

function UserList({ items }: { items: User[] }) {
  return (
    <ul className="grid gap-2">
      {items.map((u) => (
        <li
          key={u.id}
          className="rounded-lg border border-black/10 bg-white/80 px-3 py-2 text-sm"
        >
          <strong>{u.username}</strong> · {u.email} · {u.globalRole}
        </li>
      ))}
    </ul>
  );
}
