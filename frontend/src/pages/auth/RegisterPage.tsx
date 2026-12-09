import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/common/Button';

export type RegisterRole = 'COMPANY' | 'BUYER';

const roles = [
  { value: 'COMPANY', label: 'Factory / Project Owner', hint: 'Log emissions data and submit evidence for VVB review' },
  { value: 'BUYER', label: 'Corporate Buyer', hint: 'Browse credits that have been issued by a registry' },
] as const;

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(128, 'Password must be at most 128 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a number'),
  role: z.enum(['COMPANY', 'BUYER']),
});

type FormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'COMPANY',
    },
  });

  const selectedRole = useWatch({ control, name: 'role' });

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const user = await registerAccount(values);
      toast.success('Account created');
      if (user.role === 'BUYER') {
        navigate('/marketplace');
      } else {
        navigate('/company');
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Create an account</h1>
        <p className="text-sm text-slate-500">
          Register as a company or buyer on CarbonBridge.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
          <input
            type="text"
            {...register('name')}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            placeholder="Your full name"
          />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input
            type="email"
            {...register('email')}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            placeholder="you@example.com"
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
          <input
            type="password"
            {...register('password')}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            placeholder="Create a password"
          />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Account role</label>
          <select
            {...register('role')}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
          >
            {roles.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label} ({r.hint})
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-slate-500">
            {selectedRole === 'BUYER'
              ? 'Buyer accounts can browse active listings and complete simulated credit purchases.'
              : 'Company accounts can set up a profile, select challenges, and submit measurements and evidence.'}
          </p>
        </div>

        <Button type="submit" loading={submitting} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-slate-900 underline">
          Sign in
        </Link>
      </p>

      <p className="mt-2 text-center text-xs text-slate-500">
        Auditor? You are activated through an invitation from the platform administrator.
      </p>
    </div>
  );
}