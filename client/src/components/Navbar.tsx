import { useAuth } from '../context/AuthContext';
import { Badge, Button } from './ui';

export function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h4l3-7 4 14 3-7h4" />
            </svg>
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-950">Sweety</span>
          {user && (
            <Badge tone={user.role === 'doctor' ? 'sky' : 'emerald'}>
              {user.role === 'doctor' ? 'Doctor' : 'Patient'}
            </Badge>
          )}
        </div>

        {user && (
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-zinc-900">{user.name}</p>
              <p className="text-[11px] text-zinc-500">{user.email}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={logout}>
              Sign out
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
