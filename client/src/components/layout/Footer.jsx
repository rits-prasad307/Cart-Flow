import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin } from 'lucide-react';
import { Logo } from '../common/Logo';
import { useStoreSettings } from '../../context/StoreSettingsContext';

export function Footer() {
  const { settings } = useStoreSettings();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-sand bg-charcoal text-ivory/85">
      <div className="container-editorial grid grid-cols-1 gap-10 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo inverted />
          <p className="max-w-xs text-sm leading-relaxed text-ivory/70">
            Thoughtfully curated contemporary apparel, vegetable-tanned leather goods, footwear, and quiet objects for enduring daily poise.
          </p>
          <div className="space-y-2 pt-2 text-xs text-ivory/70">
            <p className="flex items-center gap-2">
              <MapPin size={13} className="shrink-0 text-champagne-light" />
              <span>{settings.storeAddress}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail size={13} className="shrink-0 text-champagne-light" />
              <a href={`mailto:${settings.supportEmail}`} className="hover:text-ivory">
                {settings.supportEmail}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Phone size={13} className="shrink-0 text-champagne-light" />
              <span>{settings.supportPhone}</span>
            </p>
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-[11px] font-medium uppercase tracking-editorial text-champagne-light font-sans">
            Shop
          </h3>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            <li><Link to="/shop" className="hover:text-ivory">All Collections</Link></li>
            <li><Link to="/shop?maxPrice=199&sort=price_asc" className="hover:text-ivory">Under ₹199</Link></li>
            <li><Link to="/shop?maxPrice=499&sort=price_asc" className="hover:text-ivory">Under ₹499</Link></li>
            <li><Link to="/category/women-clothing" className="hover:text-ivory">Women's Clothing</Link></li>
            <li><Link to="/category/bags-wallets" className="hover:text-ivory">Bags & Wallets</Link></li>
            <li><Link to="/category/mobile-accessories" className="hover:text-ivory">Mobile Accessories</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-[11px] font-medium uppercase tracking-editorial text-champagne-light font-sans">
            Client Care
          </h3>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            <li><Link to="/about" className="hover:text-ivory">Our Atelier</Link></li>
            <li><Link to="/contact" className="hover:text-ivory">Contact Concierge</Link></li>
            <li><Link to="/faq" className="hover:text-ivory">Frequently Asked Questions</Link></li>
            <li><Link to="/shipping-policy" className="hover:text-ivory">Shipping & Delivery</Link></li>
            <li><Link to="/return-policy" className="hover:text-ivory">Returns & Exchanges</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-[11px] font-medium uppercase tracking-editorial text-champagne-light font-sans">
            Account & Policies
          </h3>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            <li><Link to="/account" className="hover:text-ivory">My Account</Link></li>
            <li><Link to="/wishlist" className="hover:text-ivory">Wishlist</Link></li>
            <li><Link to="/cart" className="hover:text-ivory">Shopping Bag</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-ivory">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-ivory">Terms of Service</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ivory/10">
        <div className="container-editorial flex flex-col items-center justify-between gap-3 py-6 text-xs text-ivory/60 sm:flex-row">
          <p>© {year} Cart Flow. College Major Project Demonstration.</p>
          <p>Secure Checkout · Razorpay Test Mode & Local Demo Fallback</p>
        </div>
      </div>
    </footer>
  );
}
