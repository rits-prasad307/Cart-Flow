import { cn } from '../../utils/cn';
import { humanizeStatus } from '../../utils/format';

const VARIANT_CLASSES = {
  neutral: 'border-sand bg-cream text-stone',
  charcoal: 'border-charcoal bg-charcoal text-ivory',
  gold: 'border-champagne/40 bg-champagne/10 text-champagne-dark',
  burgundy: 'border-burgundy/30 bg-burgundy/10 text-burgundy',
  success: 'border-forest/30 bg-forest/10 text-forest',
  warning: 'border-amberwarm/30 bg-amberwarm/10 text-amberwarm',
  danger: 'border-red-800/30 bg-red-50 text-red-800',
};

export function Badge({ children, variant = 'neutral', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] whitespace-nowrap',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

const ORDER_STATUS_MAP = {
  pending_payment: 'warning',
  confirmed: 'gold',
  processing: 'gold',
  packed: 'neutral',
  shipped: 'charcoal',
  delivered: 'success',
  cancelled: 'danger',
  refunded: 'burgundy',
};

const PAYMENT_STATUS_MAP = {
  pending: 'warning',
  paid: 'success',
  demo_paid: 'gold',
  failed: 'danger',
  cancelled: 'danger',
  refunded: 'burgundy',
};

export function StatusBadge({ status, type = 'order', className }) {
  const map = type === 'payment' ? PAYMENT_STATUS_MAP : ORDER_STATUS_MAP;
  const variant = map[status] || 'neutral';
  const label = status === 'demo_paid' ? 'Test / Demo Paid' : humanizeStatus(status);
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
