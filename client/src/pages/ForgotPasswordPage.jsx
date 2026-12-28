import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { forgotFormSchema } from '../validations/schemas';
import { authApi } from '../services/endpoints';
import { usePageTitle } from '../hooks/usePageTitle';
import { getApiErrorMessage } from '../utils/format';

export default function ForgotPasswordPage() {
  usePageTitle('Forgot Password');
  const [submitted, setSubmitted] = useState(false);
  const [devResetInfo, setDevResetInfo] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotFormSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await authApi.forgotPassword(values);
      setSubmitted(true);
      setDevResetInfo(res.data?.data?.devResetInfo || null);
      toast.success('Password reset request processed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="container-editorial flex min-h-[65vh] items-center justify-center py-14">
      <div className="w-full max-w-md border border-sand bg-white p-8 sm:p-10">
        <h1 className="font-serif text-4xl font-medium text-charcoal">Reset Password</h1>
        <p className="mt-2 text-sm text-stone">
          Enter your email address to receive an expiring, single-use password reset link.
        </p>

        {!submitted ? (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label htmlFor="fp-email" className="label-editorial">Email Address</label>
              <input id="fp-email" type="email" {...register('email')} className="input-editorial" placeholder="you@example.com" />
              {errors.email && <p className="mt-1 text-xs text-burgundy">{errors.email.message}</p>}
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
              {isSubmitting ? 'Processing...' : 'Send Reset Link'}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="border border-forest/30 bg-forest/5 p-4 text-sm text-charcoal">
              If an account exists for that email address, reset instructions have been prepared.
            </div>
            {devResetInfo && (
              <div className="border border-champagne/50 bg-cream p-4 text-xs text-charcoal">
                <p className="font-semibold uppercase tracking-wider text-champagne-dark">
                  Local Development Preview (SMTP Not Configured)
                </p>
                <p className="mt-1 text-stone">{devResetInfo.note}</p>
                <Link
                  to={`/reset-password?token=${devResetInfo.token}`}
                  className="btn-secondary mt-3 w-full py-2"
                >
                  Open Reset Form
                </Link>
              </div>
            )}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-stone">
          <Link to="/login" className="underline hover:text-charcoal">Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
