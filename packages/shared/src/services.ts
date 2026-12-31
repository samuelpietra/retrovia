/** The parts of the car, in the order they show. Each one has its ready-made services. */
export const servicesByGroup = {
  engine: [
    'oil_change',
    'air_filter',
    'fuel_filter',
    'spark_plugs',
    'timing_belt',
    'drive_belt',
  ],
  brakes: ['brake_pads', 'brake_discs', 'brake_shoes', 'brake_fluid'],
  tires: ['tires', 'tire_rotation', 'wheel_alignment', 'wheel_balancing'],
  suspension_and_steering: ['shock_absorbers', 'control_arms', 'steering'],
  transmission_and_clutch: ['transmission_fluid', 'clutch'],
  cooling_and_ac: [
    'coolant',
    'water_pump',
    'radiator',
    'thermostat',
    'cabin_air_filter',
    'ac_recharge',
  ],
  electrical: ['battery', 'light_bulbs', 'alternator', 'starter_motor'],
  other: ['wiper_blades', 'exhaust'],
} as const;

export type ServiceGroup = keyof typeof servicesByGroup;
export type Service = (typeof servicesByGroup)[ServiceGroup][number];

export const serviceGroups = Object.keys(servicesByGroup) as [
  ServiceGroup,
  ...ServiceGroup[],
];
export const services = Object.values(servicesByGroup).flat() as [
  Service,
  ...Service[],
];

/** The ways a part can split across the car. No position is in two of them. */
export const positionsBySplit = {
  axle: ['front', 'rear'],
  side: ['left', 'right'],
  corner: ['front_left', 'front_right', 'rear_left', 'rear_right'],
} as const;

export type Split = keyof typeof positionsBySplit;
export type Position = (typeof positionsBySplit)[Split][number] | 'spare';

export const splits = Object.keys(positionsBySplit) as [Split, ...Split[]];
export const positions: [Position, ...Position[]] = [
  'spare',
  ...Object.values(positionsBySplit).flat(),
];

const { axle, side, corner } = positionsBySplit;

/** The services that have a position. The form insists on an answer for the ones with `asked`. */
export const positionsByService: Partial<
  Record<Service, { options: readonly Position[]; asked: boolean }>
> = {
  tires: { options: [...corner, 'spare'], asked: true },
  shock_absorbers: { options: corner, asked: true },
  brake_pads: { options: axle, asked: true },
  brake_discs: { options: axle, asked: true },
  brake_shoes: { options: axle, asked: false },
  wiper_blades: { options: axle, asked: false },
  steering: { options: side, asked: false },
  control_arms: { options: corner, asked: false },
  light_bulbs: { options: corner, asked: false },
};

/** How a part splits, judging by where it was changed. */
export function getSplit(chosen: readonly Position[]): Split | undefined {
  return splits.find((split) => {
    const options: readonly Position[] = positionsBySplit[split];
    return (
      chosen.length > 0 &&
      chosen.every((position) => options.includes(position))
    );
  });
}

/** Two names with the same key are the same service. */
export function getServiceNameKey(name: string): string {
  return name.normalize('NFC').toLowerCase();
}
