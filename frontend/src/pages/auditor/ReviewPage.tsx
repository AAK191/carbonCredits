import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import type { AxiosError } from 'axios';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { auditorService } from '../../services/auditorService';
import { submissionService } from '../../services/submissionService';
import { getErrorMessage } from '../../services/api';
import {
  CHECKLIST_ITEMS,
  type Checklist,
  type ChecklistKey,
  type IntegrityCheck,
  type ReviewDetail,
} from '../../types/review';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { FullPageSpinner } from '../../components/common/Spinner';
import { formatBytes, formatDate, formatNumber, shortHash } from '../../utils/format';
import { CATEGORY_LABELS, SECTOR_LABELS } from '../../utils/labels';
import { ReviewStatusBadge } from './AssignedProjectsPage';
import { ReviewDecisionPanel, type ReviewOutcome } from '../../components/review/ReviewDecisionPanel';
import { IntegrityStatusList } from '../../components/review/IntegrityStatusList';

const checklistShape = Object.fromEntries(CHECKLIST_ITEMS.map((i) => [i.key, z.boolean()])) as Record<
  ChecklistKey,
  z.ZodBoolean
>;

const schema = z.object({
  decision: z.enum(['CLEARED', 'CHANGES_REQUESTED', 'REJECTED'], { error: 'Select a decision' }),
  comment: z.string().trim().min(10, 'Add a comment of at least 10 characters').max(2000),
  checklist: z.object(checklistShape),
});
type FormValues = z.infer<typeof schema>;

const blankChecklist = Object.fromEntries(CHECKLIST_ITEMS.map((i) => [i.key, false])) as Checklist;

function IntegrityBadge({ result }: { result: IntegrityCheck['result'] }) {
  if (result === 'INTEGRITY_PASSED') return <Badge tone="emerald">Integrity passed</Badge>;
  if (result === 'INTEGRITY_MISMATCH') return <Badge tone="red">Integrity mismatch</Badge>;
  return <Badge tone="amber">Verification failed</Badge>;
}

export default function ReviewPage() {
  const { submissionId = '' } = useParams();
  const [detail, setDetail] = useState<ReviewDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, IntegrityCheck>>({});
  const [verifying, setVerifying] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [decisionIssues, setDecisionIssues] = useState<string[]>([]);

  const { register, control } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      decision: 'CHANGES_REQUESTED',
      comment: '',
      checklist: blankChecklist,
    },
  });

  // Must stay above early returns so hook order is identical on every render.
  const checklistValues = (useWatch({ control, name: 'checklist' }) ?? blankChecklist) as Checklist;

  const reload = async () => setDetail(await auditorService.reviewDetail(submissionId));

  // Starting is idempotent, so opening the page again does not create a second review.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await auditorService.startReview(submissionId);
        const data = await auditorService.reviewDetail(submissionId);
        if (active) setDetail(data);
      } catch (error) {
        if (active) setLoadError(getErrorMessage(error));
      }
    })();
    return () => {
      active = false;
    };
  }, [submissionId]);

  if (loadError) {
    return (
      <div className="space-y-4">
        <Link to="/auditor/assignments" className="inline-flex items-center gap-1 text-sm text-slate-500">
          <ArrowLeft className="h-4 w-4" /> Back to assigned projects
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{loadError}</div>
      </div>
    );
  }
  if (!detail) return <FullPageSpinner />;

  const { challenge, company, submission, review, evidence, history } = detail;
  const decided = Boolean(review?.decision);
  const keys = [...new Set(challenge.requiredMeasurements.map((m) => m.key))];

  const checklistComplete = CHECKLIST_ITEMS.every((item) => Boolean(checklistValues?.[item.key]));
  const integrityPassed = evidence
    .filter((file) => file.status === 'ACTIVE')
    .every((file) => checks[file._id]?.result === 'INTEGRITY_PASSED');

  const valueFor = (key: string, phase: 'BASELINE' | 'CURRENT') => {
    const entry = submission.measurements.find((m) => m.key === key && m.phase === phase);
    if (!entry) return '—';
    if (entry.periodStart) return `${entry.periodStart} to ${entry.periodEnd ?? '—'}`;
    return formatNumber(entry.value, 2);
  };

  const handleVerify = async (evidenceId: string) => {
    setVerifying(evidenceId);
    try {
      const check = await auditorService.verifyEvidence(submissionId, evidenceId);
      setChecks((prev) => ({ ...prev, [evidenceId]: check }));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setVerifying(null);
    }
  };

  const handleDecide = async (outcome: ReviewOutcome, comment: string) => {
    const labels: Record<ReviewOutcome, string> = {
      CLEARED: 'approve this submission',
      CHANGES_REQUESTED: 'request changes',
      REJECTED: 'reject this submission',
    };
    if (!window.confirm(`Are you sure you want to ${labels[outcome]}? This decision is recorded permanently.`)) {
      return;
    }

    setBusy(true);
    setDecisionIssues([]);
    try {
      await auditorService.decide(submissionId, {
        decision: outcome,
        comment,
        checklist: checklistValues,
      });
      toast.success('Decision recorded');
      await reload();
    } catch (error) {
      const details = (error as AxiosError<{ details?: { message: string }[] }>).response?.data?.details;
      setDecisionIssues(details?.map((d) => d.message) ?? []);
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link to="/auditor/assignments" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-ink">
          <ArrowLeft className="h-4 w-4" /> Back to assigned projects
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-500">
              {challenge.code} · {CATEGORY_LABELS[challenge.category]} · Cycle {submission.cycle}
            </p>
            <h1 className="text-2xl font-bold">{challenge.title}</h1>
          </div>
          <ReviewStatusBadge status={review?.decision ?? (review ? 'IN_REVIEW' : 'NOT_STARTED')} />
        </div>
      </div>

      <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-500">Company</p>
          <p className="font-medium">{company.companyName}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Sector</p>
          <p className="font-medium">{SECTOR_LABELS[company.sector as keyof typeof SECTOR_LABELS]}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Location</p>
          <p className="font-medium">
            {company.district}, {company.state}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Measurements</h2>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Measurement</th>
                <th className="px-5 py-3 font-medium">Baseline</th>
                <th className="px-5 py-3 font-medium">Current</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {keys.map((key) => {
                const def = challenge.requiredMeasurements.find((m) => m.key === key)!;
                return (
                  <tr key={key}>
                    <td className="px-5 py-3">
                      {def.label} <span className="text-slate-400">({def.unit})</span>
                    </td>
                    <td className="px-5 py-3">{valueFor(key, 'BASELINE')}</td>
                    <td className="px-5 py-3">{valueFor(key, 'CURRENT')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {submission.calculation?.status === 'ESTIMATED' && (
          <div className="rounded-xl bg-brand-canvas p-4 text-sm text-slate-700">
            <p>
              Calculated percentage reduction:{' '}
              <strong>{formatNumber(submission.calculation.reductionPercent, 2)}%</strong>. Estimated tCO2e:{' '}
              <strong>
                {submission.calculation.estimatedTco2e === null || submission.calculation.estimatedTco2e === undefined
                  ? 'not estimated (no active emission factor)'
                  : formatNumber(submission.calculation.estimatedTco2e, 4)}
              </strong>
              . Check these figures against the evidence. The company's calculation is only an estimate.
            </p>
            {submission.calculation.warnings?.map((w) => (
              <p key={w} className="mt-2 text-amber-800">
                {w}
              </p>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Evidence and integrity</h2>
        <p className="text-sm text-slate-500">
          Verify each file to re-download it, recompute its SHA-256, and compare it with the hash recorded at upload.
          Clearing re-checks every active document on the server.
        </p>

        {evidence.length === 0 && <p className="text-sm text-slate-500">No evidence has been uploaded.</p>}

        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {evidence.map((file) => {
            const check = checks[file._id];
            return (
              <div key={file._id} className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {file.documentType} · v{file.version}
                    {file.status === 'SUPERSEDED' && <Badge tone="slate">Superseded</Badge>}
                  </p>
                  <p className="text-xs text-slate-500">
                    {file.originalName} · {formatBytes(file.sizeBytes)} · uploaded {formatDate(file.uploadedAt)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Recorded SHA-256{' '}
                    <span className="font-mono" title={file.sha256}>
                      {shortHash(file.sha256)}
                    </span>
                    {check?.computedHash && (
                      <>
                        {' '}· Recomputed{' '}
                        <span className="font-mono" title={check.computedHash}>
                          {shortHash(check.computedHash)}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {check && <IntegrityBadge result={check.result} />}
                  <Button
                    variant="secondary"
                    loading={verifying === file._id}
                    onClick={() => handleVerify(file._id)}
                  >
                    Verify integrity
                  </Button>
                  <Button variant="ghost" onClick={() => submissionService.download(file)}>
                    Download
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Review decision</h2>

        {decided ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm shadow-sm">
            <p className="font-semibold">Decision recorded: {review?.decision?.replace(/_/g, ' ').toLowerCase()}</p>
            <p className="mt-2 text-slate-600">{review?.comment}</p>
            {review?.decidedAt && <p className="mt-2 text-xs text-slate-400">{formatDate(review.decidedAt)}</p>}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold">Checklist</p>
              {CHECKLIST_ITEMS.map((item) => (
                <label key={item.key} className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-brand-forest focus:ring-brand-emerald"
                    {...register(`checklist.${item.key}`)}
                  />
                  {item.label}
                </label>
              ))}
              <p className="text-sm text-slate-500">
                File integrity is checked automatically for all active documents. It is not a checkbox.
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-semibold">Integrity status</h3>
              <IntegrityStatusList evidence={evidence} checks={checks} />
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-semibold">Decision</h3>
              <ReviewDecisionPanel
                checklistComplete={checklistComplete}
                integrityPassed={integrityPassed}
                busy={busy}
                onDecide={handleDecide}
              />
            </div>

            {decisionIssues.length > 0 && (
              <ul className="space-y-1 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                {decisionIssues.map((issue) => (
                  <li key={issue}>• {issue}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {history.length > 1 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Review history</h2>
          <ul className="space-y-2 text-sm">
            {history.map((h) => (
              <li key={h.cycle} className="rounded-xl border border-slate-200 bg-white p-4">
                <span className="font-semibold">Cycle {h.cycle}:</span>{' '}
                {h.decision ? h.decision.replace(/_/g, ' ').toLowerCase() : 'in review'}
                {h.comment && <p className="mt-1 text-slate-600">{h.comment}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}