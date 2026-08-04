import { FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button, Input } from '@heroui/react';
import { useAuth } from '../lib/auth.js';
import { ThemeSwitcher } from '../components/theme-switcher.js';

export function LoginPage() {
  const { user, loading, login } = useAuth();
  if (!loading && user) return <Navigate to="/" replace />;
  return <LoginView login={login} />;
}

function LoginView({
  login,
}: {
  login: (usernameOrEmail: string, password: string) => Promise<void>;
}) {
  const [usernameOrEmail, setUsernameOrEmail] = useState('admin');
  const [password, setPassword] = useState('admin123456');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
    <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 text-foreground">
      <div className="absolute top-4 right-4">
        <ThemeSwitcher />
      </div>
      <h1 className="mp-neon-brand mb-2 text-3xl font-semibold">MP Hub</h1>
      <p className="mb-6 text-muted">Sign in to manage projects and tasks.</p>
      <LoginForm
        usernameOrEmail={usernameOrEmail}
        setUsernameOrEmail={setUsernameOrEmail}
        password={password}
        setPassword={setPassword}
        error={error}
        busy={busy}
        onSubmit={onSubmit}
      />
    </div>
  );
}

function LoginForm(props: {
  usernameOrEmail: string;
  setUsernameOrEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  error: string | null;
  busy: boolean;
  onSubmit: (e: FormEvent) => Promise<void>;
}) {
  return (
    <form
      onSubmit={(e) => void props.onSubmit(e)}
      className="flex flex-col gap-3"
    >
      <label className="grid gap-1 text-sm">
        Username or email
        <Input
          value={props.usernameOrEmail}
          onChange={(e) => props.setUsernameOrEmail(e.target.value)}
          required
        />
      </label>
      <label className="grid gap-1 text-sm">
        Password
        <Input
          type="password"
          value={props.password}
          onChange={(e) => props.setPassword(e.target.value)}
          required
        />
      </label>
      {props.error && <p className="text-sm text-danger">{props.error}</p>}
      <Button type="submit" variant="primary" isDisabled={props.busy}>
        {props.busy ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}
