import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { resetFormSchema } from '../validations/schemas';
import { authApi } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getApiErrorMessage } from '../utils/format';

export default function ResetPasswordPage() {
  usePageTitle('Set New Password');
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetFormSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await authApi.resetPassword({ token, ...values });
      setUser(res.data?.data?.user || null);
      toast.success('Your password has been reset.');
      navigate('/account', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Invalid or expired reset token.'));
    }
  };

  if (!token) {
    return (
      <div className="container-editorial py-20 text-center">
        <h1 className="font-serif text-4xl text-charcoal">Missing Reset Token</h1>
        <p className="mt-2 text-sm text-stone">Request a new password reset link to continue.</p>
        <Link to="/forgot-password" className="btn-primary mt-6">Request Link</Link>
      </div>
    );
  }

  return (
    <div className="container-editorial flex min-h-[65vh] items-center justify-center py-14">
      <div className="w-full max-w-md border border-sand bg-white p-8 sm:p-10">
        <h1 className="font-serif text-4xl font-medium text-charcoal">Set New Password</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="rp-pwd" className="label-editorial">New Password</label>
            <input id="rp-pwd" type="password" {...register('password')} className="input-editorial" placeholder="Min. 8 chars with letter & number" />
            {errors.password && <p className="mt-1 text-xs text-burgundy">{errors.password.message}</p>}
          </div>
          <div>
            <label htmlFor="rp-confirm" className="label-editorial">Confirm Password</label>
            <input id="rp-confirm" type="password" {...register('confirmPassword')} className="input-editorial" />
            {errors.confirmPassword && <p className="mt-1 text-xs text-burgundy">{errors.confirmPassword.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-burgundy w-full">
            {isSubmitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
