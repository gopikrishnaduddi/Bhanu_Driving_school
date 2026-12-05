import { courses, type TransmissionRule } from './courses';
import { rtoServices } from './services';

/** Everything a visitor can enquire about, used by the "Preferred course or service" field. */
export interface EnquiryOption {
  id: string;
  label: string;
  group: 'Driving courses' | 'Licence and RTO services';
  transmission: TransmissionRule;
}

export const enquiryOptions: EnquiryOption[] = [
  ...courses.map((course) => ({
    id: course.id,
    label: course.name,
    group: 'Driving courses' as const,
    transmission: course.transmission,
  })),
  ...rtoServices.map((service) => ({
    id: service.id,
    label: service.name,
    group: 'Licence and RTO services' as const,
    transmission: 'none' as const,
  })),
];

export function findEnquiryOption(id: string | undefined | null): EnquiryOption | undefined {
  if (!id) return undefined;
  return enquiryOptions.find((option) => option.id === id);
}

export type TransmissionChoice = 'Manual' | 'Automatic' | 'Not Sure' | 'Not Applicable';

export const transmissionChoices: TransmissionChoice[] = ['Manual', 'Automatic', 'Not Sure'];

/** One-hour lesson slots inside business hours (6:00 AM – 8:00 PM). Value = start time, HH:MM. */
export const trainingTimeSlots: { value: string; label: string }[] = Array.from({ length: 14 }, (_, index) => {
  const startHour = 6 + index;
  const format = (hour: number) => {
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const twelve = hour % 12 === 0 ? 12 : hour % 12;
    return `${twelve}:00 ${suffix}`;
  };
  return {
    value: `${String(startHour).padStart(2, '0')}:00`,
    label: `${format(startHour)} – ${format(startHour + 1)}`,
  };
});
