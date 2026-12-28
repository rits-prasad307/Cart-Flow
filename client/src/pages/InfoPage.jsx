import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle';
import { Breadcrumb } from '../components/common/Breadcrumb';

const PAGES = {
  about: {
    title: 'Our Atelier',
    subtitle: 'Quiet luxury crafted with honest materials and enduring proportions.',
    sections: [
      {
        heading: 'The Cart Flow Philosophy',
        body: 'Cart Flow was built as a study in restrained commerce—pairing tactile, lasting apparel and leather goods with a transparent, secure full-stack digital shopping experience.',
      },
      {
        heading: 'Materials & Provenance',
        body: 'From Belgian flax linen and mulberry silk to vegetable-tanned full-grain calfskin, every piece in our curated catalog prioritizes longevity over passing seasonal excess.',
      },
      {
        heading: 'Academic Demonstration Note',
        body: 'This application represents an end-to-end MERN stack college major project implementing real database catalogs, authentication, server-verified pricing, Razorpay/demo payment flows, and role-based admin analytics.',
      },
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    subtitle: 'Helpful answers about orders, shipping, coupons, and payments.',
    sections: [
      {
        heading: 'Which payment methods are supported?',
        body: 'Cart Flow integrates Razorpay in test mode for UPI, cards, and netbanking. When gateway credentials are absent locally, a clearly labelled Local Demonstration Payment Mode allows evaluating the complete order lifecycle safely.',
      },
      {
        heading: 'Are cart totals recalculated securely?',
        body: 'Yes. Every subtotal, coupon discount, GST calculation, and shipping fee is computed strictly on the backend server from MongoDB records.',
      },
      {
        heading: 'What coupon codes are available for demonstration?',
        body: 'Try WELCOME10 (10% off above ₹299), SAVE100 (₹100 off above ₹699), or EVERYDAY15 (15% off above ₹999).',
      },
    ],
  },
  shipping: {
    title: 'Shipping & Delivery Policy',
    subtitle: 'Insured pan-India dispatch directly from our Mumbai fulfillment desk.',
    sections: [
      {
        heading: 'Standard Insured Delivery',
        body: 'Complimentary on qualifying orders above ₹499 (after discounts). Delivered within 4–6 business days with full tracking.',
      },
      {
        heading: 'Express Priority Courier',
        body: 'Available at ₹99 for 1–2 business day metro delivery when ordered before 2:00 PM IST.',
      },
    ],
  },
  returns: {
    title: 'Returns & Exchanges',
    subtitle: '14-day effortless return window on unworn items with original tags.',
    sections: [
      {
        heading: 'Eligibility',
        body: 'Pieces returned in original unworn condition within 14 days of delivery qualify for a full refund or size exchange.',
      },
      {
        heading: 'How to Initiate',
        body: 'You can submit a cancellation request directly from your order tracking page while an order is being prepared, or reach out via our Contact Concierge form.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How Cart Flow safeguards account and order data.',
    sections: [
      {
        heading: 'Authentication & Security',
        body: 'Passwords are encrypted using bcrypt hashing, sessions use HTTP-only cookies with CSRF token verification, and raw payment card details are never stored on Cart Flow servers.',
      },
      {
        heading: 'Data Minimization',
        body: 'Only essential account details, delivery addresses, and immutable purchase snapshots are stored to operate the storefront and order history.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'Guidelines for using the Cart Flow storefront.',
    sections: [
      {
        heading: 'Demonstration Purpose',
        body: 'This deployment operates as a full-stack educational showcase. Product inventory, demo reviews, and local demonstration payments do not constitute live commercial transactions.',
      },
      {
        heading: 'Pricing & Stock Integrity',
        body: 'All orders are subject to backend stock verification at the time of payment confirmation.',
      },
    ],
  },
};

export default function InfoPage({ pageKey = 'about' }) {
  const data = PAGES[pageKey] || PAGES.about;
  usePageTitle(data.title);

  return (
    <div className="container-editorial py-10 sm:py-16">
      <Breadcrumb items={[{ label: data.title }]} />
      <div className="mx-auto max-w-3xl">
        <h1 className="font-serif text-4xl font-medium text-charcoal sm:text-5xl">{data.title}</h1>
        <p className="mt-3 text-base text-stone">{data.subtitle}</p>
        <div className="mt-10 space-y-8 border-t border-sand pt-10">
          {data.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-serif text-2xl font-medium text-charcoal">{sec.heading}</h2>
              <p className="mt-2 text-sm leading-relaxed text-stone">{sec.body}</p>
            </section>
          ))}
        </div>
        <div className="mt-12 border-t border-sand pt-8">
          <Link to="/contact" className="btn-secondary">
            Need Further Assistance? Contact Concierge
          </Link>
        </div>
      </div>
    </div>
  );
}
