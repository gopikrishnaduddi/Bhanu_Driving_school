/** Confirmed facilities. `icon` keys map to Lucide icons in the Facilities section. */

export type FacilityIcon =
  | 'pickup'
  | 'clock'
  | 'one-to-one'
  | 'city'
  | 'highway'
  | 'parking'
  | 'hill'
  | 'safety'
  | 'licence'
  | 'dual-control';

export interface Facility {
  id: string;
  title: string;
  description: string;
  icon: FacilityIcon;
  /** Visual weight in the layout: `lead` items get the most space. */
  weight: 'lead' | 'major' | 'minor';
}

export const facilities: Facility[] = [
  {
    id: 'pickup',
    title: 'Doorstep pickup and drop',
    description: 'Your lesson can start and finish at your door. Share your pickup location when you enquire.',
    icon: 'pickup',
    weight: 'lead',
  },
  {
    id: 'dual-control',
    title: 'Dual-control training vehicles',
    description: "A second set of pedals on the instructor's side adds a layer of safety while you learn.",
    icon: 'dual-control',
    weight: 'major',
  },
  {
    id: 'timings',
    title: 'Flexible training timings',
    description: 'Pick a lesson time that suits you, any day between 6:00 AM and 8:00 PM.',
    icon: 'clock',
    weight: 'major',
  },
  {
    id: 'one-to-one',
    title: 'One-to-one driving lessons',
    description: 'Each lesson is just you and your instructor in the car.',
    icon: 'one-to-one',
    weight: 'major',
  },
  {
    id: 'licence-prep',
    title: 'Driving licence test preparation',
    description: 'Guided practice to get you ready for your driving test.',
    icon: 'licence',
    weight: 'major',
  },
  {
    id: 'city',
    title: 'City and traffic driving',
    description: 'Practise in real city traffic with guidance.',
    icon: 'city',
    weight: 'minor',
  },
  {
    id: 'highway',
    title: 'Highway driving',
    description: 'Build confidence at higher speeds on open roads.',
    icon: 'highway',
    weight: 'minor',
  },
  {
    id: 'parking',
    title: 'Reverse and parking practice',
    description: 'Dedicated practice for reversing and parking.',
    icon: 'parking',
    weight: 'minor',
  },
  {
    id: 'hill-start',
    title: 'Hill-start practice',
    description: 'Learn to move off on a slope without rolling back.',
    icon: 'hill',
    weight: 'minor',
  },
  {
    id: 'road-safety',
    title: 'Road safety and traffic rules',
    description: 'The rules and habits that keep you and other road users safe.',
    icon: 'safety',
    weight: 'minor',
  },
];
