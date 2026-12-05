/**
 * Proportions for the stylized placeholder cars (metres). They follow the
 * published dimensions of each model closely enough to read as that car, but
 * are illustrations, not replicas, and are replaced automatically when real
 * GLB models are added to public/assets/models.
 */

export interface VehicleSpec {
  id: 'alto' | 'wagonr' | 'traffic';
  length: number;
  width: number;
  wheelbase: number;
  frontOverhang: number;
  wheelRadius: number;
  tyreWidth: number;
  track: number;
  groundClearance: number;
  /** Height of the window line along the side. */
  beltline: number;
  /** Top of the roof panel. */
  roofHeight: number;
  /** Height of the bonnet at the nose. */
  noseHeight: number;
  /** Longitudinal positions measured from the car's centre, + towards the front. */
  windshieldBase: number;
  roofFront: number;
  roofRear: number;
  rearGlassBase: number;
  bodyColor: string;
}

export const vehicleSpecs: Record<'alto' | 'wagonr', VehicleSpec> = {
  alto: {
    id: 'alto',
    length: 3.45,
    width: 1.49,
    wheelbase: 2.36,
    frontOverhang: 0.6,
    wheelRadius: 0.28,
    tyreWidth: 0.16,
    track: 1.29,
    groundClearance: 0.16,
    beltline: 0.9,
    roofHeight: 1.45,
    noseHeight: 0.74,
    windshieldBase: 0.6,
    roofFront: -0.1,
    roofRear: -1.32,
    rearGlassBase: -1.66,
    bodyColor: '#efebe3',
  },
  wagonr: {
    id: 'wagonr',
    length: 3.66,
    width: 1.62,
    wheelbase: 2.44,
    frontOverhang: 0.64,
    wheelRadius: 0.29,
    tyreWidth: 0.17,
    track: 1.41,
    groundClearance: 0.17,
    beltline: 0.98,
    roofHeight: 1.66,
    noseHeight: 0.8,
    windshieldBase: 0.92,
    roofFront: 0.04,
    roofRear: -1.62,
    rearGlassBase: -1.8,
    bodyColor: '#b9bcc0',
  },
};

/** Generic hatchback used for surrounding traffic and parked cars. */
export const trafficSpec: VehicleSpec = {
  ...vehicleSpecs.alto,
  id: 'traffic',
  length: 3.8,
  width: 1.66,
  wheelbase: 2.45,
  frontOverhang: 0.72,
  wheelRadius: 0.3,
  track: 1.45,
  beltline: 0.95,
  roofHeight: 1.5,
  noseHeight: 0.76,
  windshieldBase: 0.68,
  roofFront: -0.05,
  roofRear: -1.3,
  rearGlassBase: -1.76,
  bodyColor: '#9aa0a6',
};
