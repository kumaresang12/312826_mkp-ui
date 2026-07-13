import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Scroll the window
    window.scrollTo(0, 0);

    // Also scroll any custom scroll containers (e.g., the main content area)
    const scrollContainer = document.querySelector('.ppl-scrollbar');
    if (scrollContainer) {
      scrollContainer.scrollTo(0, 0);
    }
  }, [pathname]);

  return null;
}
