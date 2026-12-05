import { business } from '../config/business';

export interface Faq {
  id: string;
  question: string;
  answer: string;
  /** Optional follow-up action shown under the answer. */
  action?: 'whatsapp-fees' | 'directions';
}

const hours = `${business.hours.label}, ${business.hours.days.replace('–', 'to')}`;

export const faqs: Faq[] = [
  {
    id: 'course-length',
    question: 'How long is the driving course?',
    answer: `The main driving programme runs for ${business.stats.programmeDays} days.`,
  },
  {
    id: 'hours-per-day',
    question: 'How many hours will I drive per day?',
    answer: `You train for ${business.stats.dailyHours} hour a day, which adds up to ${business.stats.totalHours} hours of planned training across the programme.`,
  },
  {
    id: 'manual-automatic',
    question: 'Do you offer manual and automatic driving lessons?',
    answer: 'Yes. We offer both manual car training and automatic car training. Tell us which you prefer when you enquire.',
  },
  {
    id: 'beginners',
    question: 'Can complete beginners join?',
    answer:
      'Yes. The four-wheeler driving programme is designed for beginners and starts with an introduction to the vehicle controls.',
  },
  {
    id: 'dual-controls',
    question: 'Are the training cars equipped with dual controls?',
    answer: 'Yes. Our training vehicles are dual-control vehicles.',
  },
  {
    id: 'pickup',
    question: 'Do you provide doorstep pickup and drop?',
    answer: 'Yes, doorstep pickup and drop is available. Include your pickup location in your enquiry.',
  },
  {
    id: 'timings',
    question: 'Can I choose my preferred training time?',
    answer: `Yes. Training timings are flexible within our working hours, ${hours}. Share your preferred time when you enquire.`,
  },
  {
    id: 'languages',
    question: 'What languages are available for instruction?',
    answer: `Training is available in ${business.languages.slice(0, -1).join(', ')} and ${business.languages.at(-1)}.`,
  },
  {
    id: 'licence-help',
    question: "Do you assist with learner's and driving licences?",
    answer:
      "Yes. We provide guidance and assistance with learner's licence applications, driving licence applications and renewals, and other RTO-related requirements. We are not a government office: licences are issued by the licensing authority.",
  },
  {
    id: 'fees',
    question: 'What are the driving course fees?',
    answer: 'Fees are not listed on the website. Send us a message on WhatsApp to ask about the fees for the course you are interested in.',
    action: 'whatsapp-fees',
  },
  {
    id: 'refresher',
    question: 'Do you offer refresher driving lessons?',
    answer:
      'Yes. Refresher courses are for people who already have some driving experience and want to rebuild confidence and improve their skills.',
  },
  {
    id: 'sundays',
    question: 'Are you open on Sundays?',
    answer: `Yes. We are open ${business.hours.days.replace('–', 'to')}, ${business.hours.label}.`,
  },
  {
    id: 'location',
    question: 'Where is the driving school located?',
    answer: `${business.address.streetAddress}, ${business.address.locality}, ${business.address.region}.`,
    action: 'directions',
  },
];
