import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { auditorService } from '../../services/auditorService';
import { getErrorMessage } from '../../services/api';
import type { AuditorProfilePayload } from '../../types/review';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { FullPageSpinner } from '../../components/common/Spinner';

const schema = z.object({
  specializations: z.string().trim().min(2, 'Enter at least one specialization'),
  yearsOfExperience: z.number({ error: 'Enter your years of experience' }).int().min(0).max(60),
  location: z.string().trim().min(2, 'Enter your location').max(120),
});
type FormValues = z.infer<typeof schema>;

export default function AuditorProfilePage() {
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      specializations: '',
      yearsOfExperience: 0,
      location: '',
    },
  });

  useEffect(() => {
    auditorService
      .getProfile()
      .then((profile) => {
        if (profile) {
          reset({
            specializations: profile.specializations.join(', '),
            yearsOfExperience: profile.yearsOfExperience,
            location: profile.location,
          });
        }
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (values: FormValues) => {
    const payload: AuditorProfilePayload = {
      specializations: values.specializations
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      yearsOfExperience: values.yearsOfExperience,
      location: values.location,
    };
    try {
      await auditorService.saveProfile(payload);
      toast.success('Auditor profile saved');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (loading) return <FullPageSpinner />;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Auditor profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your organization and accreditation ID are set by the platform administrator and cannot be changed here.
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Your organization is checked against each company you are assigned to, to prevent conflicts of interest.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <Input
            label="Areas of specialization (comma-separated)"
            placeholder="Energy audits, Boiler systems, Biomass"
            error={errors.specializations?.message}
            {...register('specializations')}
          />
        </div>
        <Input
          label="Years of experience"
          type="number"
          min={0}
          error={errors.yearsOfExperience?.message}
          {...register('yearsOfExperience', { valueAsNumber: true })}
        />
        <Input label="Location" error={errors.location?.message} {...register('location')} />
        <div className="sm:col-span-2">
          <Button type="submit" loading={isSubmitting}>
            Save profile
          </Button>
        </div>
      </form>
    </div>
  );
}