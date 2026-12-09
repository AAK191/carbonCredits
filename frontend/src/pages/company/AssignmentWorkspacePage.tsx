import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import type { AxiosError } from 'axios';
import { ArrowLeft, CheckCircle2, Circle } from 'lucide-react';
import { submissionService } from '../../services/submissionService';
import { assignmentService } from '../../services/assignmentService';
import { getErrorMessage } from '../../services/api';
import { useQuery } from '../../hooks/useQuery';
import type { EvidenceFile, MeasurementEntry, Workspace } from '../../types/submission';
import { AssignmentStatusBadge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { FullPageSpinner } from '../../components/common/Spinner';
import { MeasurementForm } from '../../components/submission/MeasurementForm';
import { CalculationPanel } from '../../components/submission/CalculationPanel';
import { EvidencePanel } from '../../components/submission/EvidencePanel';
import { WithdrawPanel } from '../../components/submission/WithdrawPanel';
import { CATEGORY_LABELS, DIFFICULTY_LABELS } from '../../utils/labels';

const OPEN_STATUSES = ['IN_PROGRESS', 'CHANGES_REQUESTED', 'UNCLEAR'];
const TARGET_STANDARDS = ['UNDECIDED', 'VERRA_VCS', 'GOLD_STANDARD', 'CDM', 'OTHER'] as const;

// Works out what is still missing, using the same rules as the server.
function getChecklist(workspace: Workspace) {
  const { challenge, submission, evidence } = workspace;

  const measurementItems = challenge.requiredMeasurements.map((def) => {
    const entry = submission.measurements.find((m) => m.key === def.key && m.phase === def.phase);
    const done =
      def.unit === 'dates'
        ? Boolean(entry?.periodStart && entry?.periodEnd)
        : entry?.value !== undefined;
    const phase = def.phase === 'BASELINE' ? 'baseline' : 'current';
    return { label: `${def.label} (${phase})`, done };
  });

  const evidenceItems = challenge.requiredDocuments.map((doc) => ({
    label: `Evidence: ${doc}`,
    done: evidence.some((e) => e.documentType === doc && e.status === 'ACTIVE'),
  }));

  return [...measurementItems, ...evidenceItems];
}

export default function AssignmentWorkspacePage() {
  const { assignmentId = '' } = useParams<{ assignmentId: string }>();
  const [saving, setSaving] = useState(false);
  const [updatingStandard, setUpdatingStandard] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitIssues, setSubmitIssues] = useState<string[]>([]);

  const {
    data: workspace,
    error: loadError,
    loading,
    reload,
  } = useQuery(
    () =>
      assignmentId
        ? submissionService.workspace(assignmentId)
        : Promise.reject(new Error('Missing assignment ID')),
    [assignmentId]
  );

  if (loadError && !workspace) {
    return (
      <div className="space-y-4">
        <Link to="/company/my-challenges" className="inline-flex items-center gap-1 text-sm text-slate-500">
          <ArrowLeft className="h-4 w-4" /> Back to My Challenges
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{loadError}</div>
      </div>
    );
  }

  if (loading && !workspace) return <FullPageSpinner />;
  if (!workspace) return null;

  const { challenge, submission, evidence, calculation, lastReview } = workspace;
  const editable =
    submission.status === 'DRAFT' && OPEN_STATUSES.includes(workspace.assignment.status);
  const checklist = getChecklist(workspace);
  const remaining = checklist.filter((item) => !item.done).length;

  const handleStandardChange = async (nextStandard: string) => {
    setUpdatingStandard(true);
    try {
      await assignmentService.setStandard(assignmentId, nextStandard);
      toast.success('Target standard updated');
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUpdatingStandard(false);
    }
  };

  const handleSave = async (entries: MeasurementEntry[]) => {
    setSaving(true);
    try {
      await submissionService.saveDraft(assignmentId, entries);
      toast.success('Measurements saved');
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (documentType: string, file: File) => {
    try {
      await submissionService.uploadEvidence(assignmentId, documentType, file);
      toast.success(`${documentType} uploaded`);
      reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    }
  };

  const handleDownload = async (file: EvidenceFile) => {
    try {
      await submissionService.download(file);
    } catch {
      toast.error('This file could not be downloaded');
    }
  };

  const handleSubmit = async () => {
    if (remaining > 0) {
      toast.error(`${remaining} item(s) still missing. See the checklist.`);
      return;
    }
    if (!window.confirm('Submitting locks this work for auditor review. You cannot edit it until the auditor responds. Continue?')) {
      return;
    }

    setSubmitting(true);
    setSubmitIssues([]);
    try {
      await submissionService.submit(assignmentId);
      toast.success('Submitted for review');
      reload();
    } catch (error) {
      const details = (error as AxiosError<{ details?: { message: string }[] }>).response?.data?.details;
      setSubmitIssues(details?.map((d) => d.message) ?? []);
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link to="/company/my-challenges" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-ink">
          <ArrowLeft className="h-4 w-4" /> Back to My Challenges
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-500">
              {challenge.code} · {CATEGORY_LABELS[challenge.category]} · {DIFFICULTY_LABELS[challenge.difficulty]} · Cycle {submission.cycle}
            </p>
            <h1 className="text-2xl font-bold">{challenge.title}</h1>
          </div>
          <AssignmentStatusBadge status={workspace.assignment.status} />
        </div>
      </div>

      {lastReview && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">
            Auditor decision for cycle {lastReview.cycle}: {lastReview.decision.replace(/_/g, ' ').toLowerCase()}
          </p>
          <p className="mt-1">{lastReview.comment}</p>
        </div>
      )}

      {!editable && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
          This work is locked. It is either under auditor review or the challenge has closed.
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold">What you need to provide</h2>
        <p className="mt-1 text-sm text-slate-600">{challenge.objective}</p>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
          {challenge.implementationSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <div className="mt-5 flex flex-col gap-1.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <label htmlFor="target-standard" className="text-sm font-medium text-slate-700">
            Target standard
          </label>
          <select
            id="target-standard"
            disabled={!editable || updatingStandard}
            value={workspace.assignment.targetStandard ?? 'UNDECIDED'}
            onChange={(e) => handleStandardChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/30 disabled:bg-slate-50 disabled:text-slate-400"
          >
            {TARGET_STANDARDS.map((std) => (
              <option key={std} value={std}>
                {std.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-5 space-y-2">
          {checklist.map((item) => (
            <p key={item.label} className="flex items-center gap-2 text-sm">
              {item.done ? (
                <CheckCircle2 className="h-4 w-4 text-brand-emerald" />
              ) : (
                <Circle className="h-4 w-4 text-slate-300" />
              )}
              <span className={item.done ? 'text-slate-500 line-through' : 'text-slate-800'}>{item.label}</span>
            </p>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          {remaining === 0
            ? 'Everything is in place. You can submit for review.'
            : `${remaining} item(s) remaining before you can submit.`}
        </p>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">1. Measurements</h2>
          <p className="text-sm text-slate-500">
            Enter baseline and current figures for the same reporting period lengths where possible. Drafts can be partial.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <MeasurementForm
            definitions={challenge.requiredMeasurements}
            entries={submission.measurements}
            disabled={!editable}
            saving={saving}
            onSave={handleSave}
          />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">2. Calculation</h2>
        <CalculationPanel result={calculation} />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">3. Evidence</h2>
          <p className="text-sm text-slate-500">
            Upload one file for each required document. Use the original file exported from the source system, such as the bill, meter log, or report itself. PDF, JPG, PNG, or CSV, up to the size limit shown on the upload button.
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Each file must cover the reporting period you entered above. Re-uploading creates a new version and keeps the old one on record. Do not edit, crop, or redact a file after you have uploaded it. Make changes by uploading a new version from the original source.
          </p>
        </div>
        <EvidencePanel
          documentTypes={challenge.requiredDocuments}
          evidence={evidence}
          editable={editable}
          onUpload={handleUpload}
          onDownload={handleDownload}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">4. Submit for review</h2>
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-600">
            Submitting locks the work and sends it to an independent auditor. Each file is checked against its recorded fingerprint during review.
          </p>

          {submitIssues.length > 0 && (
            <ul className="space-y-1 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              {submitIssues.map((issue) => (
                <li key={issue}>• {issue}</li>
              ))}
            </ul>
          )}

          <Button onClick={handleSubmit} loading={submitting} disabled={!editable}>
            Submit for review
          </Button>
        </div>
      </section>

      {editable && (
        <section className="space-y-4">
          <WithdrawPanel assignmentId={assignmentId} status={workspace.assignment.status} />
        </section>
      )}
    </div>
  );
}