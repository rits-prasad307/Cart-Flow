import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, Phone, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { contactFormSchema } from '../validations/schemas';
import { miscApi } from '../services/endpoints';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { getApiErrorMessage } from '../utils/format';

export default function ContactPage() {
  usePageTitle('Contact Concierge');
  const { settings } = useStoreSettings();
  const [resultInfo, setResultInfo] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await miscApi.submitContact(values);
      setResultInfo(res.data);
      toast.success(res.data?.message || 'Message recorded.');
      reset();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Contact' }]} />
      <h1 className="font-serif text-4xl font-medium text-charcoal sm:text-5xl">
        Contact Concierge
      </h1>
      <p className="mt-2 max-w-xl text-sm text-stone">
        Questions about sizing, leather care, shipping timelines, or an existing order? Our team is here to assist.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_360px]">
        <form onSubmit={handleSubmit(onSubmit)} className="border border-sand bg-white p-8 space-y-5">
          {resultInfo && (
            <div className="border border-forest/30 bg-forest/5 p-4 text-sm text-charcoal">
              <p className="font-medium">{resultInfo.message}</p>
              {resultInfo.data?.notice && (
                <p className="mt-1 text-xs text-stone">{resultInfo.data.notice}</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="c-name" className="label-editorial">Full Name</label>
              <input id="c-name" {...register('name')} className="input-editorial" />
              {errors.name && <p className="mt-1 text-xs text-burgundy">{errors.name.message}</p>}
            </div>
            <div>
              <label htmlFor="c-email" className="label-editorial">Email Address</label>
              <input id="c-email" type="email" {...register('email')} className="input-editorial" />
              {errors.email && <p className="mt-1 text-xs text-burgundy">{errors.email.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="c-subject" className="label-editorial">Subject</label>
            <input id="c-subject" {...register('subject')} className="input-editorial" placeholder="Order inquiry, sizing help, returns..." />
            {errors.subject && <p className="mt-1 text-xs text-burgundy">{errors.subject.message}</p>}
          </div>

          <div>
            <label htmlFor="c-msg" className="label-editorial">Message</label>
            <textarea id="c-msg" rows={5} {...register('message')} className="input-editorial" placeholder="Tell us how we can help..." />
            {errors.message && <p className="mt-1 text-xs text-burgundy">{errors.message.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-burgundy">
            {isSubmitting ? 'Sending...' : 'Send Message'}
          </button>
        </form>

        <aside className="space-y-4 border border-sand bg-cream/60 p-8 self-start text-sm text-stone">
          <h2 className="font-serif text-2xl font-medium text-charcoal">Atelier Studio</h2>
          <p className="flex items-start gap-3">
            <MapPin size={17} className="mt-0.5 shrink-0 text-champagne-dark" />
            <span>{settings.storeAddress}</span>
          </p>
          <p className="flex items-center gap-3">
            <Mail size={17} className="shrink-0 text-champagne-dark" />
            <span>{settings.supportEmail}</span>
          </p>
          <p className="flex items-center gap-3">
            <Phone size={17} className="shrink-0 text-champagne-dark" />
            <span>{settings.supportPhone}</span>
          </p>
          <p className="border-t border-sand pt-4 text-xs">
            Monday – Saturday · 10:00 AM to 6:30 PM IST
          </p>
        </aside>
      </div>
    </div>
  );
}
