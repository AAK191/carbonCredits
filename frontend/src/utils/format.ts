export const formatNumber = (value: number | null | undefined, digits = 2) =>
  value === null || value === undefined
    ? '—'
    : value.toLocaleString('en-IN', { maximumFractionDigits: digits });

export const formatBytes = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export const shortHash = (hash: string) => `${hash.slice(0, 12)}…${hash.slice(-8)}`;