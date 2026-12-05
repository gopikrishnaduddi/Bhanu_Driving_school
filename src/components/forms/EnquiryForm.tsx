import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { MessageCircle, PencilLine, ShieldCheck } from 'lucide-react';
import { business } from '../../config/business';
import {
  enquiryOptions,
  findEnquiryOption,
  trainingTimeSlots,
  transmissionChoices,
} from '../../data/enquiry';
import {
  LIMITS,
  formatIndianMobile,
  normalizeIndianMobile,
  validateEnquiry,
  validateMobile,
  validateName,
  type EnquiryErrors,
  type EnquiryFormValues,
} from '../../utils/validation';
import { buildEnquiryMessage, openWhatsapp, primaryWhatsappUrl } from '../../utils/whatsapp';
import { cn } from '../../utils/cn';

interface EnquiryFormProps {
  /** Course or service to preselect. */
  presetCourseId?: string;
  /** Changing this resets the form (used when the modal is reopened). */
  resetKey?: number;
  variant: 'modal' | 'inline';
}

const groups = ['Driving courses', 'Licence and RTO services'] as const;
const knownCourseIds = enquiryOptions.map((option) => option.id);

function emptyValues(courseId = ''): EnquiryFormValues {
  return { fullName: '', mobile: '', courseId, transmission: '', preferredTime: '', pickupLocation: '', message: '' };
}

/**
 * Enquiry form. Nothing is sent to a server: on submit it builds a WhatsApp message
 * and opens WhatsApp, where the visitor reviews and sends it themselves.
 */
export function EnquiryForm({ presetCourseId, resetKey, variant }: EnquiryFormProps) {
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const [values, setValues] = useState<EnquiryFormValues>(() => emptyValues(presetCourseId));
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [ready, setReady] = useState<{ url: string; blocked: boolean } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setValues(emptyValues(presetCourseId));
    setErrors({});
    setReady(null);
  }, [presetCourseId, resetKey]);

  const option = findEnquiryOption(values.courseId);
  const isCourse = option?.group === 'Driving courses';
  const askTransmission = option?.transmission === 'ask';
  const fixedTransmission =
    option?.transmission === 'manual' ? 'Manual' : option?.transmission === 'automatic' ? 'Automatic' : null;

  const preview = useMemo(() => {
    const mobile = normalizeIndianMobile(values.mobile);
    const slot = trainingTimeSlots.find((item) => item.value === values.preferredTime);
    return buildEnquiryMessage({
      fullName: values.fullName,
      mobile: mobile ? formatIndianMobile(mobile) : values.mobile,
      courseOrService: option?.label ?? '',
      transmission: isCourse ? fixedTransmission ?? (values.transmission || undefined) : undefined,
      preferredTime: isCourse ? slot?.label : undefined,
      pickupLocation: isCourse ? values.pickupLocation : undefined,
      message: values.message,
    });
  }, [values, option, isCourse, fixedTransmission]);

  const update = (field: keyof EnquiryFormValues) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = event.target.value;
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validateOnBlur = (field: 'fullName' | 'mobile') => () => {
    const value = values[field];
    if (!value) return;
    const message = field === 'fullName' ? validateName(value) : validateMobile(value);
    setErrors((current) => ({ ...current, [field]: message }));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validateEnquiry(values, { knownCourseIds });
    setErrors(found);
    const firstInvalid = (['fullName', 'mobile', 'courseId', 'preferredTime', 'pickupLocation', 'message'] as const).find(
      (field) => found[field],
    );
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    const url = primaryWhatsappUrl(preview);
    const opened = openWhatsapp(url);
    setReady({ url, blocked: !opened });
    window.setTimeout(() => statusRef.current?.focus(), 50);
  };

  const describedBy = (field: keyof EnquiryFormValues, hint?: string) =>
    [errors[field] ? id(`${field}-error`) : null, hint ?? null].filter(Boolean).join(' ') || undefined;

  if (ready) {
    return (
      <div
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className="grid gap-5 outline-none"
        data-testid="enquiry-ready"
      >
        <div className="flex items-start gap-4">
          <span className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-gold">
            <MessageCircle size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="heading-card text-paper">Continue to WhatsApp to send your enquiry.</p>
            <p className="mt-2 text-muted">
              Your message is ready in WhatsApp. Review it and tap send: nothing is sent until you do.
              {ready.blocked ? ' Your browser blocked the new window, so use the button below.' : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <a className="btn btn-gold" href={ready.url} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={18} aria-hidden="true" />
            Open WhatsApp
          </a>
          <button type="button" className="btn btn-outline" onClick={() => setReady(null)}>
            <PencilLine size={18} aria-hidden="true" />
            Edit details
          </button>
        </div>
        <p className="text-sm text-muted">
          Prefer to call? <a className="text-champagne link-underline" href={`tel:${business.primaryCall.tel}`}>{business.primaryCall.display}</a>
        </p>
      </div>
    );
  }

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="grid gap-5" aria-describedby={id('privacy')}>
      <div className={cn('grid gap-5', variant === 'inline' && 'sm:grid-cols-2')}>
        <div>
          <label className="field-label" htmlFor={id('fullName')}>
            Full name <span className="text-gold" aria-hidden="true">*</span>
          </label>
          <input
            id={id('fullName')}
            name="fullName"
            className="field-input"
            autoComplete="name"
            maxLength={LIMITS.nameMax}
            required
            aria-required="true"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={describedBy('fullName')}
            value={values.fullName}
            onChange={update('fullName')}
            onBlur={validateOnBlur('fullName')}
          />
          {errors.fullName ? (
            <p id={id('fullName-error')} className="field-error">
              {errors.fullName}
            </p>
          ) : null}
        </div>
        <div>
          <label className="field-label" htmlFor={id('mobile')}>
            Mobile number <span className="text-gold" aria-hidden="true">*</span>
          </label>
          <input
            id={id('mobile')}
            name="mobile"
            type="tel"
            inputMode="tel"
            className="field-input"
            autoComplete="tel"
            placeholder="98765 43210"
            maxLength={LIMITS.mobileMax}
            required
            aria-required="true"
            aria-invalid={Boolean(errors.mobile)}
            aria-describedby={describedBy('mobile', id('mobile-hint'))}
            value={values.mobile}
            onChange={update('mobile')}
            onBlur={validateOnBlur('mobile')}
          />
          <p id={id('mobile-hint')} className="sr-only">
            Indian mobile number, with or without +91.
          </p>
          {errors.mobile ? (
            <p id={id('mobile-error')} className="field-error">
              {errors.mobile}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label className="field-label" htmlFor={id('courseId')}>
          Preferred course or service <span className="text-gold" aria-hidden="true">*</span>
        </label>
        <select
          id={id('courseId')}
          name="courseId"
          className="field-input"
          required
          aria-required="true"
          aria-invalid={Boolean(errors.courseId)}
          aria-describedby={describedBy('courseId')}
          value={values.courseId}
          onChange={(event) => {
            update('courseId')(event);
            setValues((current) => ({ ...current, transmission: '' }));
          }}
        >
          <option value="">Choose a course or service</option>
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {enquiryOptions
                .filter((item) => item.group === group)
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        {errors.courseId ? (
          <p id={id('courseId-error')} className="field-error">
            {errors.courseId}
          </p>
        ) : null}
      </div>

      {askTransmission ? (
        <fieldset>
          <legend className="field-label">Transmission preference</legend>
          <div className="flex flex-wrap gap-2" data-testid="transmission-field">
            {transmissionChoices.map((choice) => (
              <label key={choice} className="choice">
                <input
                  type="radio"
                  name="transmission"
                  value={choice}
                  checked={values.transmission === choice}
                  onChange={update('transmission')}
                />
                {choice}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {fixedTransmission ? (
        <p className="-mt-1 text-sm text-muted" data-testid="transmission-fixed">
          Transmission: <span className="text-paper">{fixedTransmission}</span>
        </p>
      ) : null}

      {isCourse ? (
        <div className={cn('grid gap-5', variant === 'inline' ? 'sm:grid-cols-2' : 'sm:grid-cols-2')}>
          <div>
            <label className="field-label" htmlFor={id('preferredTime')}>
              Preferred training time
            </label>
            <select
              id={id('preferredTime')}
              name="preferredTime"
              className="field-input"
              aria-invalid={Boolean(errors.preferredTime)}
              aria-describedby={describedBy('preferredTime')}
              value={values.preferredTime}
              onChange={update('preferredTime')}
            >
              <option value="">Any time ({business.hours.label})</option>
              {trainingTimeSlots.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>
            {errors.preferredTime ? (
              <p id={id('preferredTime-error')} className="field-error">
                {errors.preferredTime}
              </p>
            ) : null}
          </div>
          <div>
            <label className="field-label" htmlFor={id('pickupLocation')}>
              Pickup location
            </label>
            <input
              id={id('pickupLocation')}
              name="pickupLocation"
              className="field-input"
              autoComplete="street-address"
              placeholder="Area or landmark"
              maxLength={LIMITS.pickupMax}
              aria-invalid={Boolean(errors.pickupLocation)}
              aria-describedby={describedBy('pickupLocation')}
              value={values.pickupLocation}
              onChange={update('pickupLocation')}
            />
            {errors.pickupLocation ? (
              <p id={id('pickupLocation-error')} className="field-error">
                {errors.pickupLocation}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div>
        <div className="flex items-baseline justify-between gap-4">
          <label className="field-label" htmlFor={id('message')}>
            Additional message
          </label>
          <span className="text-xs text-muted tabular" aria-hidden="true">
            {values.message.length}/{LIMITS.messageMax}
          </span>
        </div>
        <textarea
          id={id('message')}
          name="message"
          className="field-input"
          rows={variant === 'inline' ? 3 : 3}
          maxLength={LIMITS.messageMax}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={describedBy('message')}
          value={values.message}
          onChange={update('message')}
        />
        {errors.message ? (
          <p id={id('message-error')} className="field-error">
            {errors.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 pt-1 sm:flex sm:items-center sm:justify-between">
        <button type="submit" className="btn btn-gold w-full sm:w-auto">
          <MessageCircle size={18} aria-hidden="true" />
          Continue on WhatsApp
        </button>
        <p id={id('privacy')} className="flex items-start gap-2 text-xs leading-relaxed text-muted sm:max-w-[19rem]">
          <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gold" />
          Opens WhatsApp with your message ready to review. This website does not store your details.
        </p>
      </div>
    </form>
  );
}
