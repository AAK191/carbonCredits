import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { marketplaceService } from '../../services/marketplaceService';
import { getErrorMessage } from '../../services/api';
import type { BuyerProfile } from '../../types/marketplace';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { FullPageSpinner } from '../../components/common/Spinner';

const TYPE_OPTIONS = [
  { value: 'CORPORATE', label: 'Corporate' },
  { value: 'NGO', label: 'NGO' },
  { value: 'GOVERNMENT', label: 'Government' },
  { value: 'OTHER', label: 'Other' },
];

const schema = z.object({
  organization: z.string().trim().min(2, 'Enter your organization name').max(160),
  organizationType: z.enum(['CORPORATE', 'NGO', 'GOVERNMENT', 'OTHER'], { error: 'Select a type' }),
  location: z.string().trim().min(2, 'Enter your location').max(120),
  contactPerson: z.string().trim().min(2, 'Enter a contact person').max(120),
});

export default function BuyerProfilePage() {
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BuyerProfile>({
    resolver: zodResolver(schema),
    defaultValues: { organization: '', organizationType: 'CORPORATE', location: '', contactPerson: '' },
  });

  useEffect(() => {
    marketplaceService
      .getBuyerProfile()
      .then((profile) => {
        if (profile) reset(profile);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (values: BuyerProfile) => {
    try {
      await marketplaceService.saveBuyerProfile(values);
      toast.success('Buyer profile saved');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (loading) return <FullPageSpinner />;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Buyer profile</h1>
        <p className="text-sm text-slate-500">These details appear on your demo receipts.</p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <Input label="Organization or buyer name" error={errors.organization?.message} {...register('organization')} />
        </div>
        <Select label="Organization type" options={TYPE_OPTIONS} error={errors.organizationType?.message} {...register('organizationType')} />
        <Input label="Location" error={errors.location?.message} {...register('location')} />
        <div className="sm:col-span-2">
          <Input label="Contact person" error={errors.contactPerson?.message} {...register('contactPerson')} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" loading={isSubmitting}>
            Save profile
          </Button>
        </div>
      </form>
    </div>
  );
}