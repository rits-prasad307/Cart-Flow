import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Cart Flow` : 'Cart Flow — Curated Contemporary Luxury';
  }, [title]);
}
