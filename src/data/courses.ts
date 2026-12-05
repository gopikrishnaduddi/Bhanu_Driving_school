/** Driving courses. Fees are intentionally not listed (enquire on WhatsApp). */

export type CourseId = 'four-wheeler' | 'manual' | 'automatic' | 'refresher';

/** Whether the enquiry form should ask about transmission for this course. */
export type TransmissionRule = 'ask' | 'manual' | 'automatic' | 'none';

export interface Course {
  id: CourseId;
  name: string;
  summary: string;
  /** What the learner practises, taken from the confirmed course descriptions. */
  learn: string[];
  transmission: TransmissionRule;
}

export const mainProgramme = {
  days: 30,
  dailyHours: 1,
  totalHours: 30,
} as const;

export const courses: Course[] = [
  {
    id: 'four-wheeler',
    name: 'Four-Wheeler Driving Training',
    summary:
      'A structured driving programme designed to help beginners develop practical driving skills and confidence.',
    learn: ['Vehicle controls', 'Steering and braking', 'Parking and reversing', 'City and highway driving', 'Licence test preparation'],
    transmission: 'ask',
  },
  {
    id: 'manual',
    name: 'Manual Car Training',
    summary:
      'Learn clutch control, gear shifting, steering, braking, hill starts and practical manual driving techniques.',
    learn: ['Clutch control', 'Gear shifting', 'Steering', 'Braking', 'Hill starts'],
    transmission: 'manual',
  },
  {
    id: 'automatic',
    name: 'Automatic Car Training',
    summary:
      'Learn automatic transmission driving with a focus on vehicle control, road awareness and practical traffic conditions.',
    learn: ['Vehicle control', 'Road awareness', 'Practical traffic conditions'],
    transmission: 'automatic',
  },
  {
    id: 'refresher',
    name: 'Refresher Driving Courses',
    summary:
      'Designed for individuals who already have driving experience but want to rebuild confidence and improve their skills.',
    learn: ['Rebuild confidence', 'Improve your skills'],
    transmission: 'ask',
  },
];
