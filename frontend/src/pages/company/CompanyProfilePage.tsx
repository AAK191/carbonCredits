import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { companyService } from '../../services/companyService';
import { getErrorMessage } from '../../services/api';
import { SECTOR_OPTIONS, COMPANY_SIZE_OPTIONS } from '../../utils/labels';
import { SECTOR_VALUES, COMPANY_SIZE_VALUES, type CompanyFormValues, type CompanyProfile } from '../../types/company';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { FullPageSpinner } from '../../components/common/Spinner';

const schema = z.object({
  companyName: z.string().trim().min(2, 'Enter the company name').max(160),
  officialEmail: z.string().trim().email('Enter a valid official email'),
  sector: z.enum(SECTOR_VALUES, { error: 'Select a sector' }),
  companySize: z.enum(COMPANY_SIZE_VALUES, { error: 'Select a company size' }),
  registrationNumber: z.string().trim().min(3, 'Enter the registration number').max(40),
  state: z.string().trim().min(2, 'Enter the state').max(80),
  district: z.string().trim().min(2, 'Enter the district').max(80),
  address: z.string().trim().min(5, 'Enter the address').max(300),
  contactPerson: z.string().trim().min(2, 'Enter the contact person').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, 'Enter a valid phone number (10 to 15 digits)'),
  description: z.string().trim().max(1000),
});

const toFormValues = (c: CompanyProfile): CompanyFormValues => ({
  companyName: c.companyName,
  officialEmail: c.officialEmail,
  sector: c.sector,
  companySize: c.companySize,
  registrationNumber: c.registrationNumber,
  state: c.state,
  district: c.district,
  address: c.address,
  contactPerson: c.contactPerson,
  phone: c.phone,
  description: c.description ?? '',
});

export default function CompanyProfilePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isNew, setIsNew] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { companyName: '', officialEmail: '', registrationNumber: '', state: '', district: '', address: '', contactPerson: '', phone: '', description: '' },
  });

  useEffect(() => {
    companyService
      .getMine()
      .then((company) => {
        if (company) {
          reset(toFormValues(company));
          setIsNew(false);
        }
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [reset]);

  const onSubmit = async (values: CompanyFormValues) => {
    try {
      await companyService.save(values);
      toast.success(isNew ? 'Company profile created' : 'Company profile updated');
      navigate('/company', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (loading) return <FullPageSpinner />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{isNew ? 'Complete your company profile' : 'Company profile'}</h1>
        <p className="text-sm text-slate-500">
          Your sector determines which carbon-reduction challenges are recommended to you.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <Input label="Company name" error={errors.companyName?.message} {...register('companyName')} />
        </div>
        <Input label="Official email" type="email" error={errors.officialEmail?.message} {...register('officialEmail')} />
        <Input label="Registration number" error={errors.registrationNumber?.message} {...register('registrationNumber')} />

        <Select label="Sector" options={SECTOR_OPTIONS} error={errors.sector?.message} {...register('sector')} />
        <Select
          label="Company size"
          options={COMPANY_SIZE_OPTIONS}
          error={errors.companySize?.message}
          {...register('companySize')}
        />

        <Input label="State" error={errors.state?.message} {...register('state')} />
        <Input label="District" error={errors.district?.message} {...register('district')} />

        <div className="sm:col-span-2">
          <Input label="Address" error={errors.address?.message} {...register('address')} />
        </div>

        <Input label="Contact person" error={errors.contactPerson?.message} {...register('contactPerson')} />
        <Input label="Phone number" error={errors.phone?.message} {...register('phone')} />

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-brand-ink">
            Organization description
          </label>
          <textarea
            id="description"
            rows={3}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand-emerald focus:ring-2 focus:ring-brand-emerald/30"
            {...register('description')}
          />
          {errors.description && <p className="text-xs text-red-600">{errors.description.message}</p>}
        </div>

        <div className="sm:col-span-2">
          <Button type="submit" loading={isSubmitting}>
            {isNew ? 'Save and continue' : 'Save changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}