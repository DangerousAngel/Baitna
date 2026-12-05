import type { SimState } from '@/game/character/characterState';

export type PoseInput = Pick<SimState, 'sit' | 'lie' | 'walkAmt' | 'walkPhase' | 'surfaceHeight'> & {
  jumpOffset?: number;
  idleTime?: number;
};

export const PELVIS_STAND_Y = 0.72;
const SEAT_CLEARANCE = 0.24;
const LIE_CLEARANCE = 0.22;

export interface RigPose {
  pelvisY: number;
  rootPitch: number;
  torsoPitch: number;
  legSplay: number;
  hipL: number;
  hipR: number;
  kneeL: number;
  kneeR: number;
  armL: number;
  armR: number;
  armTuck: number;
}

export function computeRigPose(sim: PoseInput): RigPose {
  const sit = sim.sit;
  const lie = sim.lie;
  const jump = Math.min(1, (sim.jumpOffset ?? 0) * 1.4);
  const idleTime = sim.idleTime ?? 0;

  const gait = sim.walkAmt * Math.max(0, 1 - sit - lie) * Math.max(0, 1 - jump * 0.8);
  const swing = Math.sin(sim.walkPhase);

  // Subtle living breathing / cozy sway while seated
  const sway = Math.sin(idleTime * 2.1) * 0.028 * sit;
  const breathBob = Math.sin(idleTime * 2.1) * 0.012 * sit;

  const isLowMajlis = sim.surfaceHeight < 0.35;
  const seatLegPitch = isLowMajlis ? -1.18 : -1.25;
  const bend = seatLegPitch * sit;
  const legSplay = (isLowMajlis ? 0.32 : 0.1) * sit;

  const sitY = sim.surfaceHeight + SEAT_CLEARANCE + breathBob;
  const lieY = sim.surfaceHeight + LIE_CLEARANCE;
  const bob = Math.abs(swing) * 0.03 * gait;

  // Mid-air jump tuck & cheerful arm lift
  const jumpArm = -0.6 * jump;
  const jumpLegL = -0.38 * jump;
  const jumpLegR = 0.24 * jump;

  return {
    pelvisY: PELVIS_STAND_Y + (sitY - PELVIS_STAND_Y) * sit + (lieY - PELVIS_STAND_Y) * lie + bob,
    rootPitch: -(Math.PI / 2) * lie,
    torsoPitch: (isLowMajlis ? -0.06 : 0.02) * sit + sway - 0.08 * jump,
    legSplay,
    hipL: -swing * 0.5 * gait + bend + jumpLegL,
    hipR: swing * 0.5 * gait + bend + jumpLegR,
    kneeL: 0.55 * Math.max(0, -swing) * gait,
    kneeR: 0.55 * Math.max(0, swing) * gait,
    armL: swing * 0.4 * gait - 0.46 * sit + sway * 0.6 + jumpArm,
    armR: -swing * 0.4 * gait - 0.46 * sit - sway * 0.6 + jumpArm,
    armTuck: 0.14 - 0.1 * sit + 0.18 * jump,
  };
}
