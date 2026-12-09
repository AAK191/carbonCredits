import { ShieldCheck, ShieldAlert } from 'lucide-react';
import type { AuditorProfile } from '../../types/review';

export function AuditorIdentityBadge({ profile }: { profile: AuditorProfile | null }) {
  if (!profile) return null;

  if (!profile.isVerified) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Verification pending. Contact the platform administrator.</span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-emerald" />
      <div className="min-w-0 text-xs text-emerald-900">
        <p className="font-semibold">Accredited VVB · {profile.organization}</p>
        {profile.accreditationId && (
          <p className="mt-0.5 truncate">
            Accreditation ID: <span className="font-mono">{profile.accreditationId}</span>
          </p>
        )}
      </div>
    </div>
  );
}