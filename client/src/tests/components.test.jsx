import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { PriceDisplay } from '../components/common/PriceDisplay';
import { QuantitySelector } from '../components/common/QuantitySelector';
import { ProductCard } from '../components/product/ProductCard';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { SafeImage } from '../components/common/SafeImage';

vi.mock('../context/WishlistContext', () => ({
  useWishlist: () => ({
    items: [],
    count: 0,
    isInWishlist: () => false,
    toggleWishlist: vi.fn(),
  }),
}));

const mockAddItem = vi.fn();
vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    cart: { items: [], itemCount: 0, pricing: {} },
    mutating: false,
    addItem: mockAddItem,
  }),
}));

let mockAuthState = { isAuthenticated: false, isAdmin: false, loading: false, user: null };
vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

describe('Cart Flow UI Components', () => {
  it('renders regular and discounted prices accurately in INR', () => {
    render(<PriceDisplay price={12990} salePrice={10990} showDiscount />);
    expect(screen.getByText('₹10,990')).toBeInTheDocument();
    expect(screen.getByText('₹12,990')).toBeInTheDocument();
    expect(screen.getByText(/Save 15%/i)).toBeInTheDocument();
  });

  it('respects min and max boundaries on QuantitySelector', () => {
    const onChange = vi.fn();
    render(<QuantitySelector value={1} min={1} max={3} onChange={onChange} />);
    const dec = screen.getByLabelText(/Decrease quantity/i);
    const inc = screen.getByLabelText(/Increase quantity/i);
    expect(dec).toBeDisabled();
    fireEvent.click(inc);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('renders ProductCard and invokes quick add for non-variant in-stock items', () => {
    const product = {
      _id: 'prod1',
      name: 'Amber Ceramic Candle',
      slug: 'amber-ceramic-candle',
      brand: 'Maison Solis',
      price: 2290,
      salePrice: null,
      stock: 10,
      images: [{ url: '/images/test.jpg', isPrimary: true }],
      variants: [],
      ratingCount: 2,
      ratingAverage: 5,
    };

    render(
      <MemoryRouter>
        <ProductCard product={product} />
      </MemoryRouter>
    );

    expect(screen.getByText('Amber Ceramic Candle')).toBeInTheDocument();
    expect(screen.getByText('₹2,290')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Quick Add/i }));
    expect(mockAddItem).toHaveBeenCalledWith({ productId: 'prod1', quantity: 1 });
  });

  it('redirects unauthenticated users from ProtectedRoute', () => {
    mockAuthState = { isAuthenticated: false, isAdmin: false, loading: false, user: null };
    render(
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <div>Private Account Area</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Sign In Screen</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.queryByText('Private Account Area')).not.toBeInTheDocument();
    expect(screen.getByText('Sign In Screen')).toBeInTheDocument();
  });

  it('renders protected content when authenticated', () => {
    mockAuthState = {
      isAuthenticated: true,
      isAdmin: false,
      loading: false,
      user: { name: 'Riya' },
    };
    render(
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <div>Private Account Area</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Sign In Screen</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Private Account Area')).toBeInTheDocument();
  });

  it('renders accessible placeholder fallback when SafeImage is missing or fails, and resets when src changes', () => {
    const { rerender } = render(
      <SafeImage src="" alt="Hair Claw Clips" fallbackLabel="Hair Claw Clips" />
    );
    expect(screen.getByRole('img', { name: 'Hair Claw Clips' })).toBeInTheDocument();

    rerender(
      <SafeImage src="/images/bad-url.jpg" alt="Coin Pouch" fallbackLabel="Coin Pouch" />
    );
    const img = screen.getByRole('img', { name: 'Coin Pouch' });
    fireEvent.error(img);
    expect(screen.getByText('Coin Pouch')).toBeInTheDocument();

    // Changing src should clear failed state and render the new image element
    rerender(
      <SafeImage src="/images/prod-coin-pouch.jpg" alt="Coin Pouch" fallbackLabel="Coin Pouch" />
    );
    const recovered = screen.getByRole('img', { name: 'Coin Pouch' });
    expect(recovered.tagName).toBe('IMG');
    expect(recovered.getAttribute('src')).toBe('/images/prod-coin-pouch.jpg');
  });
});
