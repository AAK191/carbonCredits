import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import { challengeService } from '../../services/challengeService';
import { assignmentService } from '../../services/assignmentService';
import { getErrorMessage } from '../../services/api';
import type { Challenge } from '../../types/challenge';
import { CATEGORY_LABELS, DIFFICULTY_LABELS, SECTOR_LABELS } from '../../utils/labels';
import { AssignmentStatusBadge, Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { FullPageSpinner } from '../../components/common/Spinner';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="font-semibold text-brand-ink">{title}</h2>
      <div className="mt-3 text-sm leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}

export default function ChallengeDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    challengeService
      .getOne(id)
      .then((data) => {
        if (active) setChallenge(data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <FullPageSpinner />;

  if (error || !challenge) {
    return (
      <div className="space-y-4">
        <Link to="/company/explore" className="text-sm font-semibold text-brand-emerald hover:underline">
          Back to challenges
        </Link>
        <p className="text-sm text-slate-600">{error ?? 'This challenge could not be found.'}</p>
      </div>
    );
  }

  const isStarted = Boolean(challenge.myAssignment);
  const canStart = Boolean(challenge.isRecommended) && !isStarted;

  const reloadChallenge = () =>
  challengeService
    .getOne(id)
    .then((data) => setChallenge(data))
    .catch(() => undefined);

const handleStart = async () => {
  setStarting(true);
  try {
    const assignment = await assignmentService.start(challenge._id);
    toast.success('Challenge started. Enter your measurements and evidence below.');
    navigate(`/company/my-challenges/${assignment._id}`);
  } catch (err) {
    toast.error(getErrorMessage(err));
    await reloadChallenge();
  } finally {
    setStarting(false);
  }
};


  return (
    <div className="space-y-6">
      <Link to="/company/explore" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-ink">
        <ArrowLeft className="h-4 w-4" /> Back to challenges
      </Link>

      <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-start md:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {challenge.isRecommended && <Badge tone="emerald">Recommended for your sector</Badge>}
            {challenge.myAssignment && <AssignmentStatusBadge status={challenge.myAssignment.status} />}
          </div>
          <p className="text-sm font-medium text-slate-500">
            {challenge.code} · {CATEGORY_LABELS[challenge.category]} · {DIFFICULTY_LABELS[challenge.difficulty]} ·{' '}
            {challenge.expectedDurationDays} days
          </p>
          <h1 className="text-2xl font-bold">{challenge.title}</h1>
          <p className="max-w-2xl text-sm text-slate-600">{challenge.description}</p>
        </div>

        <div className="w-full shrink-0 space-y-2 md:w-64">
          {isStarted && challenge.myAssignment ? (
            <Link
              to={`/company/my-challenges/${challenge.myAssignment.id}`}
              className="flex w-full items-center justify-center rounded-xl bg-brand-forest px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-forest/90"
            >
              Open workspace
            </Link>
          ) : (
            <Button className="w-full" onClick={handleStart} loading={starting} disabled={!canStart}>
              Start challenge
            </Button>
          )}
          {!challenge.isRecommended && !isStarted && (
            <p className="text-xs text-slate-500">
              This challenge does not apply to your sector ({SECTOR_LABELS[challenge.applicableSectors[0]]}
              {challenge.applicableSectors.length > 1 ? ' and others' : ''}), so it can be viewed but not started.
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Objective">
          <p>{challenge.objective}</p>
        </Section>

        <Section title="Expected duration">
          <p>{challenge.expectedDurationDays} days</p>
        </Section>

        <Section title="Implementation steps">
          <ol className="list-decimal space-y-2 pl-5">
            {challenge.implementationSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Section>

        <Section title="Required measurements">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 font-medium">Measurement</th>
                <th className="py-2 font-medium">Unit</th>
                <th className="py-2 font-medium">Period</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {challenge.requiredMeasurements.map((m) => (
                <tr key={`${m.key}-${m.phase}`}>
                  <td className="py-2">{m.label}</td>
                  <td className="py-2">{m.unit}</td>
                  <td className="py-2">{m.phase === 'BASELINE' ? 'Baseline' : 'Current'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="Required documents">
          <ul className="list-disc space-y-1.5 pl-5">
            {challenge.requiredDocuments.map((doc) => (
              <li key={doc}>{doc}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">You upload these in the workspace after starting.</p>
        </Section>

        <Section title="Evaluation criteria">
          <ul className="list-disc space-y-1.5 pl-5">
            {challenge.evaluationCriteria.map((criterion) => (
              <li key={criterion}>{criterion}</li>
            ))}
          </ul>
        </Section>
      </div>
    </div>
  );
}