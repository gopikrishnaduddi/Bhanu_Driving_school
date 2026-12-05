/** Licence and RTO assistance. The school assists; it is not a government office. */

export type ServiceId = 'learners-licence' | 'driving-licence' | 'licence-renewal' | 'other-rto';

export interface RtoService {
  id: ServiceId;
  name: string;
  description: string;
}

export const rtoServices: RtoService[] = [
  {
    id: 'learners-licence',
    name: "Learner's Licence Assistance",
    description: "Guidance and assistance with the learner's licence application process.",
  },
  {
    id: 'driving-licence',
    name: 'Driving Licence Assistance',
    description: 'Support with the driving licence application and related procedures.',
  },
  {
    id: 'licence-renewal',
    name: 'Driving Licence Renewal',
    description: 'Assistance with the driving licence renewal process.',
  },
  {
    id: 'other-rto',
    name: 'Other RTO-Related Services',
    description: 'Contact the driving school for assistance with additional RTO-related requirements.',
  },
];

export const rtoDisclaimer =
  'Sri Bhanu Motor Driving School offers guidance and paperwork assistance only. We are not a government office or an authorised agent of the Transport Department, and we cannot guarantee approval: licences are issued by the licensing authority.';
