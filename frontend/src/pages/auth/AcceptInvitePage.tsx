import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';

type Preview =
  | {
      state: 'READY';
      name: string;
      email: string;
      accreditationId: string;
      organization: string;
      expiresAt: string;
    }
  | { state: 'ALREADY_ACTIVATED'; email: string; message: string }
  | { state: 'INVALID' | 'INACTIVE_ORG'; message?: string };

const FALLBACK_MESSAGE =
  'This invitation link is invalid or has expired. Ask your administrator for a new one.';

const schema = z
  .object({
    password: z
      .string()
      .min(10, 'At least 10 characters')
      .max(128)
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
type FormValues = z.infer<typeof schema>;

export default function AcceptInvitePage() {
  // The token stays in the URL until activation succeeds, so a refresh or
  // remount does not lose it.
  const [params, setParams] = useSearchParams();
  const token = params.get('token') ?? '';

  const [preview, setPreview] = useState<Preview | null>(null);
  const [activatedEmail, setActivatedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (!token) return;
    let active = true;
    setPreview(null);
    api
      .get<{ data: Preview }>('/auth/auditor-invite-info', { params: { token } })
      .then((r) => {
        if (active) setPreview(r.data.data);
      })
      .catch((err: unknown) => {
        if (active) setPreview({ state: 'INVALID', message: getErrorMessage(err) });
      });
    return () => {
      active = false;
    };
  }, [token]);

  const onSubmit = async (values: FormValues) => {
    try {
      const res = await api.post<{ data: { email: string } }>('/auth/accept-auditor-invite', {
        token,
        password: values.password,
      });
      setActivatedEmail(res.data.data.email);
      // Only now remove the token from the address bar.
      setParams({}, { replace: true });
      toast.success('Account activated');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const shell = (children: React.ReactNode, title: string, subtitle?: string) => (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-forest text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-brand-ink">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );

  if (activatedEmail) {
    return shell(
      <div className="space-y-5 rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto h-10 w-10 text-brand-emerald" />
        <p className="text-sm text-slate-700">Your auditor account is ready. Sign in with:</p>
        <p className="font-mono text-sm font-semibold text-brand-ink">{activatedEmail}</p>
        <Link
          to="/login"
          className="inline-flex w-full items-center justify-center rounded-xl bg-brand-forest px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-forest/90"
        >
          Go to sign in
        </Link>
      </div>,
      'Account activated'
    );
  }

  if (!token) {
    return shell(
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        This invitation link is missing its token. Open the full link that your administrator sent,
        or ask for a new one.
      </div>,
      'Invitation link incomplete'
    );
  }

  if (!preview) {
    return shell(<div className="h-40 animate-pulse rounded-2xl bg-slate-200/60" />, 'Checking invitation');
  }

  if (preview.state === 'ALREADY_ACTIVATED') {
    return shell(
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm shadow-sm">
        <p className="text-slate-700">{preview.message}</p>
        <p className="font-mono text-sm font-semibold">{preview.email}</p>
        <Link to="/login" className="font-semibold text-brand-emerald hover:underline">
          Go to sign in
        </Link>
      </div>,
      'Already activated'
    );
  }

  if (preview.state !== 'READY') {
    return shell(
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {preview.message || FALLBACK_MESSAGE}
      </div>,
      'Invitation unavailable'
    );
  }

  return shell(
    <div className="space-y-6">
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm shadow-sm">
        <p className="font-semibold text-brand-ink">{preview.name}</p>
        <p className="font-mono text-xs text-slate-600">{preview.email}</p>
        <p className="text-xs text-slate-500">
          Verified Auditor · {preview.organization} · Accreditation ID {preview.accreditationId}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <p className="text-sm text-slate-600">Choose a password for this account. You will use it to sign in.</p>
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" loading={isSubmitting} className="w-full">
          Set password and activate
        </Button>
        <p className="text-center text-xs text-slate-500">This link works once.</p>
      </form>
    </div>,
    'Activate your auditor account',
    `Invitation expires ${new Date(preview.expiresAt).toLocaleString('en-IN')}`
  );
}