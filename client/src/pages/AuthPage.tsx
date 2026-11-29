import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Input,
  Select,
} from '../components/ui';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('patient');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password, role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h4l3-7 4 14 3-7h4" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
            {mode === 'login' ? 'Sign in to Sweety' : 'Create your Sweety account'}
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Track daily blood glucose readings and monitor monthly trends.
          </p>
        </div>

        <Card>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 rounded-xl border border-zinc-200 bg-zinc-50 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={[
                  'rounded-lg py-1.5 text-xs font-medium transition-[background-color,color] duration-150 cursor-pointer',
                  mode === 'login'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800',
                ].join(' ')}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={[
                  'rounded-lg py-1.5 text-xs font-medium transition-[background-color,color] duration-150 cursor-pointer',
                  mode === 'register'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800',
                ].join(' ')}
              >
                Sign up
              </button>
            </div>

            {error && (
              <Alert tone="error" onDismiss={() => setError(null)}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              {mode === 'register' && (
                <>
                  <Input
                    label="Full name"
                    type="text"
                    placeholder="Alex Rivera"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <Select<UserRole>
                    label="Account type"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    options={[
                      { label: 'Patient', value: 'patient' },
                      { label: 'Doctor', value: 'doctor' },
                    ]}
                  />
                </>
              )}

              <Input
                label="Email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                hint={mode === 'register' ? 'Minimum 6 characters' : undefined}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="rounded-xl border border-zinc-200/80 bg-white/70 px-4 py-3 text-[11px] text-zinc-500">
          <p className="font-medium text-zinc-700">Seeded demo accounts</p>
          <p className="mt-0.5 tabular-nums">Patient: demo@sweety.app / Password123!</p>
          <p className="tabular-nums">Doctor: doctor@sweety.app / Password123!</p>
        </div>
      </div>
    </div>
  );
}
