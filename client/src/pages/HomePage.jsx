import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Truck, RotateCcw, Headphones, Quote } from 'lucide-react';
import toast from 'react-hot-toast';
import { catalogApi, miscApi } from '../services/endpoints';
import { usePageTitle } from '../hooks/usePageTitle';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { ProductGrid } from '../components/product/ProductGrid';
import { SafeImage } from '../components/common/SafeImage';
import { RatingStars } from '../components/common/RatingStars';
import { ErrorState } from '../components/common/ErrorState';
import { formatCurrency, getApiErrorMessage } from '../utils/format';

export default function HomePage() {
  usePageTitle('Everyday Style, Thoughtfully Priced');
  const { settings } = useStoreSettings();

  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const loadHomepage = async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, featRes, newRes, bestRes, testRes] = await Promise.all([
        catalogApi.listCategories({ featured: 'true' }),
        catalogApi.listProducts({ featured: 'true', limit: 4 }),
        catalogApi.listProducts({ newArrival: 'true', limit: 4 }),
        catalogApi.listProducts({ bestSeller: 'true', limit: 4 }),
        catalogApi.getTestimonials(),
      ]);
      setCategories(catRes.data?.data?.categories || []);
      setFeatured(featRes.data?.data?.products || []);
      setNewArrivals(newRes.data?.data?.products || []);
      setBestSellers(bestRes.data?.data?.products || []);
      setTestimonials(testRes.data?.data?.testimonials || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load storefront collections right now.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomepage();
  }, []);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await miscApi.subscribeNewsletter({
        email: newsletterEmail.trim(),
        source: 'homepage',
      });
      toast.success(res.data?.message || 'Subscribed to Cart Flow dispatches.');
      setNewsletterEmail('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Please enter a valid email address.'));
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="bg-ivory">
      {/* 1. Editorial Hero */}
      <section className="relative overflow-hidden border-b border-sand bg-cream">
        <div className="relative min-h-[540px] w-full sm:min-h-[600px] lg:min-h-[650px]">
          <img
            src="/images/hero-editorial.jpg"
            alt="Cart Flow luxury linen blazer, cognac leather tote, cashmere scarf, and sunglasses"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ivory/95 via-ivory/75 to-ivory/15 sm:from-ivory/90 sm:via-ivory/60 sm:to-transparent" />

          <div className="container-editorial relative flex min-h-[540px] items-center py-16 sm:min-h-[600px] lg:min-h-[650px]">
            <div className="max-w-xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-champagne-dark">
                Everyday Value Edit · India
              </p>
              <h1 className="mt-4 font-serif text-5xl font-medium leading-[1.08] text-charcoal sm:text-6xl lg:text-[68px]">
                Everyday Essentials, Thoughtfully Priced.
              </h1>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-stone sm:text-base">
                Cotton kurtis, daily tees, casual sneakers, bags, home staples, and phone
                accessories starting from ₹79 — styled simply and built for daily life.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to="/shop" className="btn-burgundy px-8 py-3.5">
                  Shop Collection <ArrowRight size={15} />
                </Link>
                <Link to="/shop?maxPrice=499&sort=price_asc" className="btn-secondary bg-ivory/60 px-7 py-3.5">
                  Shop Under ₹499
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="container-editorial py-12">
          <ErrorState title="Could not reach the catalog API" message={error} onRetry={loadHomepage} />
        </div>
      )}

      {/* 2. Featured Categories */}
      <section className="container-editorial py-16 sm:py-20">
        <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
              Collections
            </p>
            <h2 className="mt-2 font-serif text-4xl font-medium text-charcoal">Shop by Category</h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wideui text-charcoal transition-colors hover:text-burgundy"
          >
            View All Pieces <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4 lg:grid-cols-7">
          {(loading ? Array.from({ length: 7 }) : categories).map((cat, idx) =>
            loading ? (
              <div key={idx} className="space-y-3">
                <div className="skeleton aspect-square w-full" />
                <div className="skeleton mx-auto h-3 w-20" />
              </div>
            ) : (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="group block text-center"
              >
                <div className="aspect-square overflow-hidden border border-sand bg-cream">
                  <SafeImage
                    src={cat.image}
                    alt={cat.name}
                    fallbackLabel={cat.name}
                    className="transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-3 font-serif text-lg font-medium text-charcoal transition-colors group-hover:text-burgundy">
                  {cat.name}
                </h3>
                <p className="text-[11px] text-stone tabular-nums">{cat.productCount} pieces</p>
              </Link>
            )
          )}
        </div>
      </section>

      {/* Budget & Everyday Curated Collections */}
      <section className="container-editorial pb-16">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: 'Under ₹199',
              subtitle: 'Phone cases, cables, socks, mugs, slides & small daily finds.',
              to: '/shop?maxPrice=199&sort=price_asc',
              label: 'Explore Picks',
            },
            {
              title: 'Under ₹499',
              subtitle: 'Cotton kurtis, casual tees, wallets, sling bags & home basics.',
              to: '/shop?maxPrice=499&sort=price_asc',
              label: 'Shop Under ₹499',
            },
            {
              title: 'Everyday Essentials',
              subtitle: 'Most practical daily-wear favourites priced honestly for repeat use.',
              to: '/shop?tag=everyday-essentials&sort=popular',
              label: 'View Essentials',
            },
          ].map((col) => (
            <Link
              key={col.title}
              to={col.to}
              className="group flex flex-col justify-between border border-sand bg-white p-7 transition-colors hover:border-champagne"
            >
              <div>
                <p className="text-[10px] font-medium uppercase tracking-editorial text-champagne-dark">
                  Value Edit
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-charcoal group-hover:text-burgundy">
                  {col.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-stone">{col.subtitle}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wideui text-charcoal group-hover:text-burgundy">
                {col.label} <ArrowRight size={13} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Trending / Featured Products */}
      <section className="border-y border-sand bg-cream/45 py-16 sm:py-20">
        <div className="container-editorial">
          <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
                Curator's Edit
              </p>
              <h2 className="mt-2 font-serif text-4xl font-medium text-charcoal">Trending Now</h2>
            </div>
            <Link
              to="/shop?featured=true"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wideui text-charcoal hover:text-burgundy"
            >
              Explore Featured <ArrowRight size={14} />
            </Link>
          </div>
          <ProductGrid products={featured} loading={loading} />
        </div>
      </section>

      {/* 4. New Arrivals */}
      <section className="container-editorial py-16 sm:py-20">
        <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
              Just Landed
            </p>
            <h2 className="mt-2 font-serif text-4xl font-medium text-charcoal">New Arrivals</h2>
          </div>
          <Link
            to="/shop?newArrival=true"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wideui text-charcoal hover:text-burgundy"
          >
            View All New <ArrowRight size={14} />
          </Link>
        </div>
        <ProductGrid products={newArrivals} loading={loading} />
      </section>

      {/* 5. Promotional Editorial Banner */}
      <section className="relative overflow-hidden bg-charcoal text-ivory">
        <div className="container-editorial grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-0">
          <div className="py-16 lg:pr-14">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-champagne-light">
              Smart Daily Carry
            </p>
            <h2 className="mt-3 font-serif text-4xl font-medium leading-tight sm:text-5xl">
              Practical Bags Built for Daily Commutes.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/75">
              Roomy college totes, crossbody slings, backpacks, and slim wallets starting at just
              ₹129. Enjoy 10% off orders above ₹299 with code{' '}
              <span className="font-medium tracking-wider text-champagne-light">WELCOME10</span>.
            </p>
            <div className="mt-8">
              <Link
                to="/category/bags-wallets"
                className="inline-flex items-center gap-2 border border-champagne-light px-7 py-3 text-xs font-medium uppercase tracking-wideui text-ivory transition-colors hover:bg-champagne-light hover:text-charcoal"
              >
                Shop Bags & Wallets <ArrowRight size={15} />
              </Link>
            </div>
          </div>
          <div className="relative aspect-[16/10] w-full lg:aspect-auto lg:h-full lg:min-h-[420px]">
            <SafeImage
              src="/images/promo-atelier.jpg"
              alt="Burgundy leather crossbody bag, antique gold watch, and silk pocket square"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 6. Best Sellers */}
      <section className="container-editorial py-16 sm:py-20">
        <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
              Client Favorites
            </p>
            <h2 className="mt-2 font-serif text-4xl font-medium text-charcoal">Best Sellers</h2>
          </div>
          <Link
            to="/shop?bestSeller=true&sort=popular"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wideui text-charcoal hover:text-burgundy"
          >
            Shop Most Loved <ArrowRight size={14} />
          </Link>
        </div>
        <ProductGrid products={bestSellers} loading={loading} />
      </section>

      {/* 7. Benefits Strip */}
      <section className="border-y border-sand bg-white">
        <div className="container-editorial grid grid-cols-1 gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: 'Secure Payments',
              text: 'Server-verified Razorpay checkout with encrypted signature validation.',
            },
            {
              icon: Truck,
              title: 'Pan-India Delivery',
              text: `Free standard shipping on orders above ${formatCurrency(settings.freeShippingThreshold ?? 499)}.`,
            },
            {
              icon: RotateCcw,
              title: '14-Day Easy Returns',
              text: 'Hassle-free returns and size exchanges on unworn items.',
            },
            {
              icon: Headphones,
              title: 'Dedicated Concierge',
              text: 'Personal sizing guidance and responsive post-order support.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-sand bg-cream text-champagne-dark">
                  <Icon size={20} strokeWidth={1.4} />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-medium text-charcoal">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone">{item.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Client Testimonials */}
      {testimonials.length > 0 && (
        <section className="container-editorial py-16 sm:py-20">
          <div className="mb-10 text-center">
            <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
              Notes from Our Patrons
            </p>
            <h2 className="mt-2 font-serif text-4xl font-medium text-charcoal">Client Reflections</h2>
            <p className="mx-auto mt-2 max-w-lg text-xs text-stone">
              Seeded entries are clearly marked as demo content until genuine customer reviews are posted.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {testimonials.slice(0, 3).map((t) => (
              <article key={t._id} className="flex flex-col border border-sand bg-white p-7">
                <div className="flex items-center justify-between">
                  <RatingStars rating={t.rating} size={13} />
                  <Quote size={18} className="text-sand" />
                </div>
                {t.title && (
                  <h3 className="mt-4 font-serif text-xl font-medium text-charcoal">{t.title}</h3>
                )}
                <p className="mt-2 flex-1 text-sm leading-relaxed text-stone">{t.comment}</p>
                <div className="mt-5 border-t border-sand/60 pt-4">
                  <p className="text-xs font-medium text-charcoal">{t.authorName}</p>
                  {t.product && (
                    <Link
                      to={`/product/${t.product.slug}`}
                      className="text-[11px] text-champagne-dark hover:underline"
                    >
                      {t.product.name}
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 9. Newsletter */}
      <section className="border-t border-sand bg-cream py-16">
        <div className="container-editorial mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-medium uppercase tracking-editorial text-champagne-dark">
            The Cart Flow Dispatch
          </p>
          <h2 className="mt-2 font-serif text-4xl font-medium text-charcoal">
            Receive Private Previews
          </h2>
          <p className="mt-2 text-sm text-stone">
            Subscribe for seasonal releases, atelier stories, and 10% off your first order.
          </p>
          <form
            onSubmit={handleNewsletter}
            className="mx-auto mt-7 flex max-w-lg flex-col gap-3 sm:flex-row"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="input-editorial flex-1 bg-white"
            />
            <button type="submit" disabled={subscribing} className="btn-burgundy whitespace-nowrap">
              {subscribing ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
