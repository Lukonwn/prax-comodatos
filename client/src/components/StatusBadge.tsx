import { STATUS_LABEL } from '../utils/format';

const STYLES: Record<string, string> = {
  approved_automatic: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25',
  pending_manual_review: 'bg-amber-50 text-amber-900 ring-amber-600/30',
  approved_manual: 'bg-teal-50 text-teal-800 ring-teal-600/25',
  rejected: 'bg-red-50 text-red-800 ring-red-600/25',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STYLES[status] ?? 'bg-areia text-petroleo ring-petroleo/20'}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}
