/** Training vehicles. Transmission is intentionally not stated for either car. */

export type VehicleId = 'alto' | 'wagonr';

export interface Vehicle {
  id: VehicleId;
  name: string;
  shortName: string;
  bodyStyle: string;
  description: string;
  features: string[];
}

export const vehicles: Vehicle[] = [
  {
    id: 'alto',
    name: 'Maruti Suzuki Alto',
    shortName: 'Alto',
    bodyStyle: 'Compact hatchback',
    description: 'A compact, lightweight hatchback that is easy to manoeuvre on busy streets.',
    features: [
      'Dual-control training vehicle',
      'Suitable for practical driving instruction',
      'Designed around learner safety and control',
    ],
  },
  {
    id: 'wagonr',
    name: 'Maruti Suzuki WagonR',
    shortName: 'WagonR',
    bodyStyle: 'Tall hatchback',
    description: 'A tall hatchback with an upright seating position and large windows.',
    features: [
      'Dual-control training vehicle',
      'Suitable for practical driving instruction',
      'Designed around learner safety and control',
    ],
  },
];
