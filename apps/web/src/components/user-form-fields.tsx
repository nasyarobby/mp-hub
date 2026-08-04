import { Input } from '@heroui/react';
import type { CreateUserInput, GlobalRole } from '@mp/shared';
import { GLOBAL_ROLES } from '@mp/shared';

type Props = {
  form: CreateUserInput;
  setForm: (form: CreateUserInput) => void;
};

export function UserFormFields({ form, setForm }: Props) {
  return (
    <>
      <label className="grid gap-1 text-sm">
        Username
        <Input
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
          required
        />
      </label>
      <label className="grid gap-1 text-sm">
        Email
        <Input
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
      </label>
      <UserPasswordAndRole form={form} setForm={setForm} />
    </>
  );
}

function UserPasswordAndRole({ form, setForm }: Props) {
  return (
    <>
      <label className="grid gap-1 text-sm">
        Password
        <Input
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span>Role</span>
        <select
          className="rounded-lg border border-separator bg-surface px-3 py-2"
          value={form.globalRole}
          onChange={(e) =>
            setForm({ ...form, globalRole: e.target.value as GlobalRole })
          }
        >
          {GLOBAL_ROLES.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
