import { FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button, Input } from '@heroui/react';
import { useAuth } from '../lib/auth.js';

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const [usernameOrEmail, setUsernameOrEmail] = useState('admin');
  const [password, setPassword] = useState('admin123456');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(usernameOrEmail, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <h1 className="mb-2 text-3xl font-semibold">MP Hub</h1>
      <p className="mb-6 text-black/60">Sign in to manage projects and tasks.</p>
      <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-3">
        <label className="grid gap-1 text-sm">
          Username or email
          <Input
            value={usernameOrEmail}
            onChange={(e) => setUsernameOrEmail(e.target.value)}
            required
          />
        </label>
        <label className="grid gap-1 text-sm">
          Password
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <Button type="submit" variant="primary" isDisabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </div>
  );
}
