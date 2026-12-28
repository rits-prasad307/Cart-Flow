import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { registerFormSchema } from '../validations/schemas';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { getApiErrorMessage } from '../utils/format';

export default function RegisterPage() {
  usePageTitle('Create Account');
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values) => {
    try {
      await registerUser(values);
      toast.success('Welcome to Cart Flow! Your account is ready.');
      navigate('/account', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <div className="container-editorial flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-md border border-sand bg-white p-8 shadow-subtle sm:p-10">
        <div className="text-center">
          <p className="text-[10px] font-medium uppercase tracking-editorial text-champagne-dark">
            Join Cart Flow
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-charcoal">Create Account</h1>
          <p className="mt-2 text-xs text-stone">
            Enjoy faster checkout, order tracking, and saved wishlists.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="label-editorial">Full Name</label>
            <input id="reg-name" type="text" {...register('name')} className="input-editorial" placeholder="Ananya Deshmukh" />
            {errors.name && <p className="mt-1 text-xs text-burgundy">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="label-editorial">Email Address</label>
            <input id="reg-email" type="email" {...register('email')} className="input-editorial" placeholder="you@example.com" />
            {errors.email && <p className="mt-1 text-xs text-burgundy">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-phone" className="label-editorial">Phone (optional)</label>
            <input id="reg-phone" type="tel" {...register('phone')} className="input-editorial" placeholder="+91 98765 43210" />
          </div>

          <div>
            <label htmlFor="reg-password" className="label-editorial">Password</label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPwd ? 'text' : 'password'}
                {...register('password')}
                className="input-editorial pr-10"
                placeholder="Min. 8 chars with letter & number"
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
            {errors.password && <p className="mt-1 text-xs text-burgundy">{errors.password.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="label-editorial">Confirm Password</label>
            <input
              id="reg-confirm"
              type={showPwd ? 'text' : 'password'}
              {...register('confirmPassword')}
              className="input-editorial"
              placeholder="Re-enter your password"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-burgundy">{errors.confirmPassword.message}</p>
            )}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-burgundy mt-2 w-full py-3.5">
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-stone">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-charcoal underline hover:text-burgundy">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
