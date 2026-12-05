import { useEffect, useRef, useState, type RefObject } from 'react';

interface Options {
  rootMargin?: string;
  threshold?: number | number[];
  /** Stop observing after the first time the element is in view. */
  once?: boolean;
}

/** Tracks whether an element intersects the viewport (or a margin around it). */
export function useInView<T extends Element>(options: Options = {}): [RefObject<T | null>, boolean] {
  const { rootMargin = '0px', threshold = 0, once = false } = options;
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) observer.disconnect();
      },
      { rootMargin, threshold },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [rootMargin, threshold, once]);

  return [ref, inView];
}
