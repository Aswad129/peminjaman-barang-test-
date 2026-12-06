import { BORROWING_STATUS_CONFIG, CONDITION_CONFIG } from '../utils/formatters';

export function BorrowingStatusBadge({ borrowing }) {
  const effectiveKey = borrowing?.is_overdue ? 'overdue' : borrowing?.status;
  const config = BORROWING_STATUS_CONFIG[effectiveKey] || {
    label: effectiveKey || '-',
    className: 'bg-slate-100 text-slate-700',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${config.className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {borrowing?.is_overdue
        ? `Terlambat ${borrowing.days_overdue} hari`
        : config.label}
    </span>
  );
}

export function ConditionBadge({ condition }) {
  const config = CONDITION_CONFIG[condition] || {
    label: condition || '-',
    className: 'bg-slate-100 text-slate-700',
  };

  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}
