import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export interface EnquiryPreset {
  /** Course or service id to preselect, e.g. 'manual' or 'licence-renewal'. */
  courseId?: string;
}

interface EnquiryContextValue {
  isOpen: boolean;
  preset: EnquiryPreset;
  /** Increments on every open so the form can reset to the new preset. */
  openCount: number;
  openEnquiry: (preset?: EnquiryPreset) => void;
  closeEnquiry: () => void;
}

const EnquiryContext = createContext<EnquiryContextValue | null>(null);

export function EnquiryProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [preset, setPreset] = useState<EnquiryPreset>({});
  const [openCount, setOpenCount] = useState(0);

  const openEnquiry = useCallback((next: EnquiryPreset = {}) => {
    setPreset(next);
    setOpenCount((count) => count + 1);
    setOpen(true);
  }, []);

  const closeEnquiry = useCallback(() => setOpen(false), []);

  const value = useMemo(
    () => ({ isOpen, preset, openCount, openEnquiry, closeEnquiry }),
    [isOpen, preset, openCount, openEnquiry, closeEnquiry],
  );

  return <EnquiryContext.Provider value={value}>{children}</EnquiryContext.Provider>;
}

export function useEnquiry(): EnquiryContextValue {
  const value = useContext(EnquiryContext);
  if (!value) throw new Error('useEnquiry must be used inside <EnquiryProvider>');
  return value;
}
