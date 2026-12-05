import { useCallback, useRef } from 'react';
import { X } from 'lucide-react';
import { useEnquiry } from '../../context/EnquiryContext';
import { useDialog } from '../../hooks/useDialog';
import { business } from '../../config/business';
import { findEnquiryOption } from '../../data/enquiry';
import { EnquiryForm } from './EnquiryForm';

/** The enquiry form in a modal dialog, opened from any "Start Your Journey" or "Enquire" button. */
export function EnquiryModal() {
  const { isOpen, preset, openCount, closeEnquiry } = useEnquiry();
  const ref = useRef<HTMLDialogElement>(null);
  const close = useCallback(() => closeEnquiry(), [closeEnquiry]);
  useDialog(ref, isOpen, close);
  const selected = findEnquiryOption(preset.courseId);

  return (
    <dialog
      ref={ref}
      aria-labelledby="enquiry-title"
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto bg-transparent p-0"
      data-testid="enquiry-dialog"
    >
      <div className="flex min-h-full items-end justify-center sm:items-center sm:p-6">
        <div className="dialog-panel relative w-full max-w-[44rem] border border-line bg-ink-2 shadow-[0_40px_120px_-20px_rgb(0_0_0/0.9)] sm:rounded-[3px]">
          <div className="h-[3px] w-full bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_22px,transparent_22px_38px)]" />
          <div className="flex items-start justify-between gap-6 px-5 pb-2 pt-6 sm:px-9 sm:pt-8">
            <div>
              <h2 id="enquiry-title" tabIndex={-1} data-autofocus className="heading-card text-[1.6rem] text-paper outline-none sm:text-[1.9rem]">
                Start your driving journey
              </h2>
              <p className="mt-2 max-w-[32rem] text-[0.95rem] text-muted">
                {selected
                  ? `Add your details, then send your enquiry about ${selected.label} on WhatsApp.`
                  : `Add your details, then send your enquiry on WhatsApp. We're open ${business.hours.days.replace('–', 'to')}, ${business.hours.label}.`}
              </p>
            </div>
            <button
              type="button"
              onClick={closeEnquiry}
              aria-label="Close enquiry form"
              className="-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[2px] text-paper hover:text-champagne"
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-9 sm:pb-9">
            <EnquiryForm variant="modal" presetCourseId={preset.courseId} resetKey={openCount} />
          </div>
        </div>
      </div>
    </dialog>
  );
}
