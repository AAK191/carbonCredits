import { Badge } from '../common/Badge';
import { TARGET_STANDARD_LABELS } from '../../utils/lifecycle';
import type { Listing } from '../../types/marketplace';

export function TransparencyBadges({ listing }: { listing: Listing }) {
  const issued = Boolean(listing.registrySerial);

  return (
    <div className="flex flex-wrap gap-2">
      <Badge tone={issued ? 'emerald' : 'slate'}>
        {issued ? `Registry: ${listing.registrySerial}` : `Standard: ${TARGET_STANDARD_LABELS[listing.standard] ?? listing.standard}`}
      </Badge>
      {listing.verifiedBy && <Badge tone="forest">Verified by: {listing.verifiedBy}</Badge>}
      {listing.evidenceAuditTrail && <Badge tone="sky">Evidence audit trail available</Badge>}
      {!issued && <Badge tone="amber">Registry issuance pending</Badge>}
    </div>
  );
}