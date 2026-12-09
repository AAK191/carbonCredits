import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { ArrowLeft } from 'lucide-react';
import { adminService, type ChallengePayload } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { ChallengeAdmin } from '../../types/admin';
import { Button } from '../../components/common/Button';
import { FullPageSpinner } from '../../components/common/Spinner';
import { CATEGORY_LABELS, DIFFICULTY_LABELS, SECTOR_OPTIONS } from '../../utils/labels';

interface FormValues {
  code: string;
  title: string;
  description: string;
  objective: string;
  category: 'ENERGY_EFFICIENCY' | 'RENEWABLE_ENERGY' | 'AGRICULTURE';
  applicableSectors: string[];
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  expectedDurationDays: number;
  implementationSteps: string;
  evaluationCriteria: string;
  requiredDocuments: string;
  requiredMeasurements: string;
  isActive: boolean;
}

const lines = (value: string) =>
  value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

function parseMeasurement(line: string) {
  const parts = line.split('|').map((p) => p.trim());
  if (parts.length !== 4 || !['BASELINE', 'CURRENT'].includes(parts[3])) {
    throw new Error(`Measurement "${line}" must be: key | Label | unit | BASELINE or CURRENT`);
  }
  return { key: parts[0], label: parts[1], unit: parts[2], phase: parts[3] as 'BASELINE' | 'CURRENT' };
}

const toFormValues = (c: ChallengeAdmin): FormValues => ({
  code: c.code,
  title: c.title,
  description: c.description,
  objective: c.objective,
  category: c.category,
  applicableSectors: c.applicableSectors,
  difficulty: c.difficulty,
  expectedDurationDays: c.expectedDurationDays,
  implementationSteps: c.implementationSteps.join('\n'),
  evaluationCriteria: c.evaluationCriteria.join('\n'),
  requiredDocuments: c.requiredDocuments.join('\n'),
  requiredMeasurements: c.requiredMeasurements.map((m) => `${m.key} | ${m.label} | ${m.unit} | ${m.phase}`).join('\n'),
  isActive: c.isActive,
});

export default function ChallengeFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(isEdit);

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      code: '',
      title: '',
      description: '',
      objective: '',
      category: 'ENERGY_EFFICIENCY',
      applicableSectors: [],
      difficulty: 'MEDIUM',
      expectedDurationDays: 90,
      implementationSteps: '',
      evaluationCriteria: '',
      requiredDocuments: '',
      requiredMeasurements: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!id) return;
    adminService
      .challenge(id)
      .then((c) => reset(toFormValues(c)))
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [id, reset]);

  const onSubmit = async (values: FormValues) => {
    let payload: ChallengePayload;
    try {
      payload = {
        code: values.code.trim().toUpperCase(),
        title: values.title.trim(),
        description: values.description.trim(),
        objective: values.objective.trim(),
        category: values.category,
        applicableSectors: values.applicableSectors,
        difficulty: values.difficulty,
        expectedDurationDays: Number(values.expectedDurationDays),
        implementationSteps: lines(values.implementationSteps),
        evaluationCriteria: lines(values.evaluationCriteria),
        requiredDocuments: lines(values.requiredDocuments),
        requiredMeasurements: lines(values.requiredMeasurements).map(parseMeasurement),
        isActive: values.isActive,
      };
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Check the measurement format');
      return;
    }

    try {
      if (isEdit && id) {
        await adminService.updateChallenge(id, payload);
        toast.success('Challenge updated');
      } else {
        await adminService.createChallenge(payload);
        toast.success('Challenge created');
      }
      navigate('/admin/challenges');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (loading) return <FullPageSpinner />;

  const field = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/30';

  return (
    <div className="max-w-4xl space-y-6">
      <Link to="/admin/challenges" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-ink">
        <ArrowLeft className="h-4 w-4" /> Back to challenges
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{isEdit ? 'Edit challenge' : 'New challenge'}</h1>
        <p className="text-sm text-slate-500">Each sector sees only the challenges that list it.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-5 sm:grid-cols-3">
          <label className="space-y-1.5 text-sm font-medium">
            Code (e.g. EE-008)
            <input className={field} {...register('code', { required: true })} />
          </label>
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
            Title
            <input className={field} {...register('title', { required: true })} />
          </label>
        </div>

        <label className="block space-y-1.5 text-sm font-medium">
          Description
          <textarea rows={3} className={field} {...register('description', { required: true })} />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Objective
          <textarea rows={2} className={field} {...register('objective', { required: true })} />
        </label>

        <div className="grid gap-5 sm:grid-cols-3">
          <label className="space-y-1.5 text-sm font-medium">
            Category
            <select className={field} {...register('category')}>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            Difficulty
            <select className={field} {...register('difficulty')}>
              {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            Expected duration (days)
            <input type="number" min={1} max={730} className={field} {...register('expectedDurationDays', { valueAsNumber: true })} />
          </label>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Applicable sectors</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {SECTOR_OPTIONS.map((s) => (
              <label key={s.value} className="flex items-center gap-2 text-sm">
                <input type="checkbox" value={s.value} className="h-4 w-4 rounded border-slate-300" {...register('applicableSectors')} />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block space-y-1.5 text-sm font-medium">
          Implementation steps (one per line)
          <textarea rows={4} className={field} {...register('implementationSteps')} />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Evaluation criteria (one per line)
          <textarea rows={3} className={field} {...register('evaluationCriteria')} />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Required documents (one per line)
          <textarea rows={3} className={field} {...register('requiredDocuments')} />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          Required measurements (one per line: key | Label | unit | BASELINE or CURRENT)
          <textarea rows={6} className={`${field} font-mono text-xs`} {...register('requiredMeasurements')} />
        </label>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300" {...register('isActive')} />
          Active (visible to companies and able to be started)
        </label>

        <div className="flex gap-3">
          <Button type="submit" loading={isSubmitting}>{isEdit ? 'Save changes' : 'Create challenge'}</Button>
          <Link to="/admin/challenges" className="inline-flex items-center rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}