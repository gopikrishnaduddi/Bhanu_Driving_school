/** The 30-day programme, divided into the four stages shown in the 3D training journey. */

export interface TrainingStage {
  id: string;
  index: number;
  firstDay: number;
  lastDay: number;
  dayLabel: string;
  heading: string;
  summary: string;
  topics: string[];
  /** Short description of the 3D setting, also used as the fallback illustration caption. */
  setting: string;
}

export const trainingStages: TrainingStage[] = [
  {
    id: 'stage-1',
    index: 0,
    firstDay: 1,
    lastDay: 7,
    dayLabel: 'Days 01–07',
    heading: 'Start Your Engine',
    summary:
      'Your first week is about feeling at home behind the wheel: learning the controls and moving the car smoothly at low speed on an open practice ground.',
    topics: [
      'Introduction to vehicle controls',
      'Steering control',
      'Clutch control',
      'Braking',
      'Basic driving techniques',
      'Starting and stopping',
    ],
    setting: 'Practice ground with traffic cones and road markings',
  },
  {
    id: 'stage-2',
    index: 1,
    firstDay: 8,
    lastDay: 14,
    dayLabel: 'Days 08–14',
    heading: 'Master the Fundamentals',
    summary:
      'Week two adds the skills everyday driving depends on: changing gears, turning cleanly, reversing and parking.',
    topics: ['Gear shifting', 'Turning', 'Reverse driving', 'Parking', 'Vehicle positioning'],
    setting: 'Parking bays, road curves and a reversing area',
  },
  {
    id: 'stage-3',
    index: 2,
    firstDay: 15,
    lastDay: 21,
    dayLabel: 'Days 15–21',
    heading: 'Navigate the City',
    summary:
      'Week three takes you onto real roads: traffic, junctions, hill starts and your first highway driving, keeping to the left as Indian roads require.',
    topics: ['City traffic', 'Highway driving', 'Hill starts', 'Junctions', 'Road awareness'],
    setting: 'City streets with traffic lights, lanes and pedestrian crossings',
  },
  {
    id: 'stage-4',
    index: 3,
    firstDay: 22,
    lastDay: 30,
    dayLabel: 'Days 22–30',
    heading: 'Drive with Confidence',
    summary:
      'The final stretch builds independence: driving with less prompting, under supervision, and getting ready for your licence test.',
    topics: [
      'Independent driving skills under appropriate supervision',
      'Road safety',
      'Traffic awareness',
      'Driving licence test preparation',
      'Confidence development',
    ],
    setting: 'Open highway towards the hills',
  },
];

/**
 * Scroll timeline of the journey section, as fractions of its scroll length.
 * The 3D camera/vehicle timeline and the text panels both read these values,
 * which keeps the scene and the stage indicator in sync.
 */
export const journeyTimeline = {
  intro: [0, 0.07],
  stages: [
    [0.07, 0.29],
    [0.29, 0.52],
    [0.52, 0.76],
    [0.76, 0.95],
  ],
  outro: [0.95, 1],
} as const;

/** Day of the programme (1–30) for a scroll progress value. */
export function dayForProgress(progress: number): number {
  const { stages } = journeyTimeline;
  if (progress <= stages[0][0]) return 1;
  for (let i = 0; i < stages.length; i += 1) {
    const [start, end] = stages[i];
    if (progress <= end) {
      const stage = trainingStages[i];
      const t = (progress - start) / (end - start);
      return Math.min(stage.lastDay, Math.max(stage.firstDay, Math.floor(stage.firstDay + t * (stage.lastDay - stage.firstDay + 1))));
    }
  }
  return 30;
}

/** Index (0–3) of the stage being shown at a scroll progress value. */
export function stageForProgress(progress: number): number {
  const { stages } = journeyTimeline;
  for (let i = stages.length - 1; i >= 0; i -= 1) {
    if (progress >= stages[i][0]) return i;
  }
  return 0;
}
