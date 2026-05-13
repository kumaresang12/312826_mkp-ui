import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const scrollPositions = new Map();

export default function ScrollRestoration() {
  const location = useLocation();
  const key = location.pathname + location.search;

  useEffect(() => {
    const savedPosition = scrollPositions.get(key);
    if (savedPosition) {
      window.scrollTo(0, savedPosition);
    }

    const handleScroll = () => {
      scrollPositions.set(key, window.scrollY);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [key]);

  return null;
}
