import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(120),
});

type FormValues = z.infer<typeof schema>;

export default function ProfilePage() {
  const { user, setUser } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: { name: user?.name ?? '' },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      const updated = await authService.updateProfile({ name: values.name });
      setUser(updated);
      toast.success('Profile updated');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-sm text-slate-500">Manage your account details</p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <Input label="Full name" error={errors.name?.message} {...register('name')} />
        <Input label="Email" value={user?.email ?? ''} disabled readOnly />
        <p className="text-xs text-slate-500">Email and role cannot be changed here.</p>
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          Save changes
        </Button>
      </form>
    </div>
  );
}