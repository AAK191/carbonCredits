import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { auditorAdminService, type AuditorOrganization } from '../../services/auditorAdminService';
import { getErrorMessage } from '../../services/api';
import { useQuery } from '../../hooks/useQuery';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { formatDate } from '../../utils/format';

// Standards a VVB can be accredited to verify. Add entries here when new standards are supported.
const STANDARDS = [
  { value: 'VERRA_VCS', label: 'Verra VCS' },
  { value: 'GOLD_STANDARD', label: 'Gold Standard' },
];
const STANDARD_LABEL: Record<string, string> = Object.fromEntries(
  STANDARDS.map((s) => [s.value, s.label])
);

const EMPTY_VVB = { name: '', domains: '', engagementRef: '', expiresAt: '', standards: [] as string[] };
const EMPTY_STAFF = { vvbId: '', name: '', workEmail: '', staffId: '' };

const STATUS_TONE = { ACTIVE: 'emerald', EXPIRED: 'amber', SUSPENDED: 'red' } as const;
const STATUS_TEXT = { ACTIVE: 'Accredited', EXPIRED: 'Engagement expired', SUSPENDED: 'Suspended' } as const;

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-brand-ink">{title}</h2>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </section>
  );
}

export default function AdminAuditorAccessPage() {
  const orgs = useQuery(() => auditorAdminService.organizations(), []);
  const invites = useQuery(() => auditorAdminService.invites(), []);

  const [busy, setBusy] = useState(false);
  const [vvbForm, setVvbForm] = useState(EMPTY_VVB);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF);
  const [issued, setIssued] = useState<{ url: string; email: string; expiresAt: string } | null>(null);

  const vvbs: AuditorOrganization[] = orgs.data ?? [];

  // Only VVBs that are active, unexpired, and accredited for at least one standard can take staff.
  const assignableVvbs = vvbs.filter(
    (v) => v.contractStatus === 'ACTIVE' && (v.accreditedStandards?.length ?? 0) > 0
  );

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      orgs.reload();
      invites.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const addVvb = (event: FormEvent) => {
    event.preventDefault();
    if (vvbForm.standards.length === 0) {
      toast.error('Select at least one standard the VVB is accredited to verify.');
      return;
    }
    run(async () => {
      await auditorAdminService.createOrganization({
        name: vvbForm.name.trim(),
        allowedDomains: vvbForm.domains
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean),
        contractReferenceId: vvbForm.engagementRef.trim(),
        contractExpiresAt: new Date(vvbForm.expiresAt).toISOString(),
        accreditedStandards: vvbForm.standards,
      });
      setVvbForm(EMPTY_VVB);
    }, 'VVB added');
  };

  const registerStaff = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await auditorAdminService.invite({
        organizationId: staffForm.vvbId,
        name: staffForm.name.trim(),
        email: staffForm.workEmail.trim(),
        accreditationId: staffForm.staffId.trim(),
      });
      setIssued({ url: result.activationUrl, email: staffForm.workEmail, expiresAt: result.expiresAt });
      setStaffForm(EMPTY_STAFF);
      toast.success('Auditor invitation created');
      invites.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleVvb = (vvb: AuditorOrganization) => {
    if (vvb.isActive) {
      const reason = window.prompt(
        `Reason for suspending ${vvb.name}? All of its auditors lose access immediately.`
      );
      if (!reason || reason.trim().length < 5) return;
      run(
        () => auditorAdminService.updateOrganization(vvb._id, { isActive: false, reason: reason.trim() }),
        `${vvb.name} suspended`
      );
    } else {
      run(
        () => auditorAdminService.updateOrganization(vvb._id, { isActive: true }),
        `${vvb.name} reinstated`
      );
    }
  };

  const toggleStandard = (value: string, checked: boolean) =>
    setVvbForm({
      ...vvbForm,
      standards: checked ? [...vvbForm.standards, value] : vvbForm.standards.filter((s) => s !== value),
    });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold">Auditor Access</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Carbon standards accredit verification bodies (VVBs). A VVB then assigns its own qualified staff to audit
          projects. CarbonBridge records these relationships and enforces them when assigning work. It does not
          accredit VVBs or decide verification outcomes.
        </p>
      </div>

      {/* 1. Accredited VVBs */}
      <Section
        title="1. Accredited VVBs"
        description="Verification bodies accredited by a standard. Each one is limited to the standards it is accredited for."
      >
        {orgs.loading && <div className="h-32 animate-pulse rounded-2xl bg-slate-200/60" />}
        {orgs.error && <p className="text-sm text-red-600">{orgs.error}</p>}
        {orgs.data && vvbs.length === 0 && (
          <EmptyState title="No VVBs onboarded">Add an accredited VVB before inviting any staff auditor.</EmptyState>
        )}

        {vvbs.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">VVB</th>
                  <th className="px-5 py-3 font-medium">Accredited for</th>
                  <th className="px-5 py-3 font-medium">Email domains</th>
                  <th className="px-5 py-3 font-medium">Engagement</th>
                  <th className="px-5 py-3 font-medium">Staff auditors</th>
                  <th className="px-5 py-3 font-medium text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vvbs.map((vvb) => (
                  <tr key={vvb._id}>
                    <td className="px-5 py-4">
                      <p className="font-medium">{vvb.name}</p>
                      <p className="text-xs text-slate-500">Ref {vvb.contractReferenceId}</p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(vvb.accreditedStandards ?? []).length === 0 ? (
                          <Badge tone="amber">No standard set</Badge>
                        ) : (
                          vvb.accreditedStandards.map((s) => (
                            <Badge key={s} tone="forest">
                              {STANDARD_LABEL[s] ?? s}
                            </Badge>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{vvb.allowedDomains.join(', ')}</td>
                    <td className="px-5 py-4 space-y-1">
                      <Badge tone={STATUS_TONE[vvb.contractStatus]}>{STATUS_TEXT[vvb.contractStatus]}</Badge>
                      <p className="text-xs text-slate-500">until {formatDate(vvb.contractExpiresAt)}</p>
                    </td>
                    <td className="px-5 py-4">{vvb.accreditedAuditors}</td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        variant="ghost"
                        disabled={busy || vvb.contractStatus === 'EXPIRED'}
                        onClick={() => toggleVvb(vvb)}
                      >
                        {vvb.isActive ? 'Suspend VVB' : 'Reinstate VVB'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form
          onSubmit={addVvb}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2"
        >
          <p className="text-sm font-semibold md:col-span-2">Onboard a VVB</p>
          <Input
            label="VVB legal name"
            value={vvbForm.name}
            onChange={(e) => setVvbForm({ ...vvbForm, name: e.target.value })}
          />
          <Input
            label="Organisation email domains"
            placeholder="@vvb-example.org"
            value={vvbForm.domains}
            onChange={(e) => setVvbForm({ ...vvbForm, domains: e.target.value })}
          />
          <Input
            label="Engagement agreement reference"
            value={vvbForm.engagementRef}
            onChange={(e) => setVvbForm({ ...vvbForm, engagementRef: e.target.value })}
          />
          <Input
            label="Engagement valid until"
            type="date"
            value={vvbForm.expiresAt}
            onChange={(e) => setVvbForm({ ...vvbForm, expiresAt: e.target.value })}
          />

          <fieldset className="space-y-2 md:col-span-2">
            <legend className="text-sm font-medium">Accredited to verify (per standard)</legend>
            <p className="text-xs text-slate-500">
              Tick only the standards the VVB holds accreditation for. Staff from this VVB can only be assigned to
              projects under these standards.
            </p>
            <div className="flex flex-wrap gap-6 pt-1">
              {STANDARDS.map((s) => (
                <label key={s.value} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={vvbForm.standards.includes(s.value)}
                    onChange={(e) => toggleStandard(s.value, e.target.checked)}
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="md:col-span-2">
            <Button type="submit" loading={busy}>
              Add VVB
            </Button>
          </div>
        </form>
      </Section>

      {/* 2. VVB staff auditors */}
      <Section
        title="2. Register VVB staff auditor"
        description="Invite a qualified auditor employed by an accredited VVB. The invitation can only be sent to that VVB's email domain."
      >
        {assignableVvbs.length === 0 && !orgs.loading && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            No VVB is currently active and accredited. Onboard a VVB and set its standards in section 1 first.
          </div>
        )}

        <form
          onSubmit={registerStaff}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2"
        >
          <Select
            label="Employing VVB"
            options={assignableVvbs.map((v) => ({
              value: v._id,
              label: `${v.name} (${v.accreditedStandards.map((s) => STANDARD_LABEL[s] ?? s).join(', ')})`,
            }))}
            value={staffForm.vvbId}
            onChange={(e) => setStaffForm({ ...staffForm, vvbId: e.target.value })}
          />
          <Input
            label="Auditor full name"
            value={staffForm.name}
            onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
          />
          <Input
            label="Work email"
            type="email"
            value={staffForm.workEmail}
            onChange={(e) => setStaffForm({ ...staffForm, workEmail: e.target.value })}
          />
          <Input
            label="Auditor qualification or staff ID"
            helper="From the VVB's competence register. Verified by you before inviting."
            value={staffForm.staffId}
            onChange={(e) => setStaffForm({ ...staffForm, staffId: e.target.value })}
          />
          <div className="md:col-span-2">
            <Button type="submit" loading={busy} disabled={!staffForm.vvbId}>
              Send invitation
            </Button>
          </div>
        </form>

        {issued && (
          <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm">
            <p className="font-semibold text-emerald-900">Invitation sent to {issued.email}</p>
            <p className="text-emerald-900">
              Share this one-time link through a secure channel. It expires {formatDate(issued.expiresAt)}.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                readOnly
                value={issued.url}
                className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 font-mono text-xs"
              />
              <Button
                variant="secondary"
                onClick={() => navigator.clipboard.writeText(issued.url).then(() => toast.success('Link copied'))}
              >
                Copy link
              </Button>
            </div>
            <button className="text-xs underline" onClick={() => setIssued(null)}>
              Dismiss
            </button>
          </div>
        )}
      </Section>

      {/* 3. Pending invitations */}
      <Section
        title="3. Pending invitations"
        description="Invitations not yet activated. An invitation becomes inactive once the auditor sets a password."
      >
        {invites.loading && <div className="h-24 animate-pulse rounded-2xl bg-slate-200/60" />}
        {invites.error && <p className="text-sm text-red-600">{invites.error}</p>}
        {invites.data && invites.data.length === 0 && (
          <EmptyState title="No pending invitations">Nothing is waiting for activation.</EmptyState>
        )}
        {invites.data && invites.data.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Auditor</th>
                  <th className="px-5 py-3 font-medium">Employing VVB</th>
                  <th className="px-5 py-3 font-medium">Staff ID</th>
                  <th className="px-5 py-3 font-medium">Link expires</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invites.data.map((inv) => (
                  <tr key={inv._id}>
                    <td className="px-5 py-4">
                      <p className="font-medium">{inv.name}</p>
                      <p className="font-mono text-xs text-slate-500">{inv.email}</p>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{inv.organization ?? '—'}</td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-600">{inv.accreditationId}</td>
                    <td className="px-5 py-4 text-xs text-slate-500">{formatDate(inv.expiresAt)}</td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        variant="ghost"
                        disabled={busy}
                        onClick={() =>
                          run(() => auditorAdminService.revokeInvite(inv._id), `Invitation for ${inv.email} revoked`)
                        }
                      >
                        Revoke
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}