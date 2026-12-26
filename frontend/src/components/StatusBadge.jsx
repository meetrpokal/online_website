import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

const STATUS_STYLES = {
  online: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  checking: 'border-amber-200 bg-amber-50 text-amber-700',
  offline: 'border-rose-200 bg-rose-50 text-rose-700',
};

function StatusBadge({ state = 'checking', label }) {
  const Icon =
    state === 'online' ? CheckCircle2 : state === 'offline' ? XCircle : Loader2;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${STATUS_STYLES[state] || STATUS_STYLES.checking}`}
    >
      <Icon className={`h-3.5 w-3.5 ${state === 'checking' ? 'animate-spin' : ''}`} />
      {label}
    </span>
  );
}

export default StatusBadge;
