import type { EvidenceFile } from '../../types/submission';
import type { IntegrityCheck } from '../../types/review';
import { Badge } from '../common/Badge';
import { shortHash } from '../../utils/format';

function IntegrityBadge({ result }: { result?: IntegrityCheck['result'] }) {
  if (result === 'INTEGRITY_PASSED') return <Badge tone="emerald">Hash matches</Badge>;
  if (result === 'INTEGRITY_MISMATCH') return <Badge tone="red">Hash mismatch</Badge>;
  if (result === 'VERIFICATION_FAILED') return <Badge tone="amber">Could not verify</Badge>;
  return <Badge tone="slate">Not yet verified</Badge>;
}

export function IntegrityStatusList({
  evidence,
  checks,
}: {
  evidence: EvidenceFile[];
  checks: Record<string, IntegrityCheck>;
}) {
  const active = evidence.filter((file) => file.status === 'ACTIVE');

  if (active.length === 0) {
    return <p className="text-sm text-slate-500">No active evidence has been uploaded.</p>;
  }

  return (
    <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
      {active.map((file) => {
        const check = checks[file._id];
        return (
          <li key={file._id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div className="min-w-0">
              <p className="font-medium">
                {file.documentType} · v{file.version}
              </p>
              <p className="font-mono text-xs text-slate-500">
                Recorded {shortHash(file.sha256)}
                {check?.computedHash ? ` · Recalculated ${shortHash(check.computedHash)}` : ''}
              </p>
            </div>
            <IntegrityBadge result={check?.result} />
          </li>
        );
      })}
    </ul>
  );
}