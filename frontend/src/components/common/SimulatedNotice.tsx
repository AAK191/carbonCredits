export function SimulatedNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      className={`rounded-xl border border-amber-300 bg-amber-50 text-amber-900 ${
        compact ? 'px-3 py-2 text-xs' : 'p-4 text-sm'
      }`}
    >
      <p className="font-semibold">SIMULATED CARBON CREDITS — NOT OFFICIALLY ISSUED.</p>
      {!compact && (
        <p className="mt-1">
          Internal platform allocations are for demonstration only. They are not registry issuances and cannot be
          traded or retired as official carbon credits.
        </p>
      )}
    </div>
  );
}