import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { loginFormSchema } from '../validations/schemas';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getApiErrorMessage } from '../utils/format';

export default function LoginPage() {
  usePageTitle('Sign In');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPwd, setShowPwd] = useState(false);

  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/account';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      const user = await login(values);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}.`);
      navigate(user.role === 'admin' && redirectTo === '/account' ? '/admin' : redirectTo, {
        replace: true,
      });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Invalid email or password.'));
    }
  };

  return (
    <div className="container-editorial flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-md border border-sand bg-white p-8 shadow-subtle sm:p-10">
        <div className="text-center">
          <p className="text-[10px] font-medium uppercase tracking-editorial text-champagne-dark">
            Cart Flow Member
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-charcoal">Sign In</h1>
          <p className="mt-2 text-xs text-stone">
            Access your orders, saved addresses, and wishlist.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
          <div>
            <label htmlFor="login-email" className="label-editorial">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="input-editorial"
              placeholder="you@example.com"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-burgundy">{errors.email.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="label-editorial">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="mb-1.5 text-[11px] text-champagne-dark hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                {...register('password')}
                className="input-editorial pr-10"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone hover:text-charcoal"
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-burgundy">{errors.password.message}</p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-burgundy w-full py-3.5">
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone">
          New to Cart Flow?{' '}
          <Link to="/register" className="font-medium text-charcoal underline hover:text-burgundy">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
