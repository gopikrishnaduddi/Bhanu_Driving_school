import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { dayForProgress, journeyTimeline, stageForProgress, trainingStages } from '../../src/data/trainingStages';
import { HILL, SEGMENT_COUNT, hillY, poseAt, segments } from '../../src/components/three/core/journeyPath';
import { business } from '../../src/config/business';

describe('stage timeline', () => {
  it('covers 30 days in four contiguous stages', () => {
    expect(trainingStages.map((stage) => [stage.firstDay, stage.lastDay])).toEqual([
      [1, 7],
      [8, 14],
      [15, 21],
      [22, 30],
    ]);
    for (let i = 1; i < journeyTimeline.stages.length; i += 1) {
      expect(journeyTimeline.stages[i][0]).toBe(journeyTimeline.stages[i - 1][1]);
    }
  });

  it('maps scroll progress to the right stage and day, in both directions', () => {
    expect(stageForProgress(0)).toBe(0);
    expect(stageForProgress(0.2)).toBe(0);
    expect(stageForProgress(0.4)).toBe(1);
    expect(stageForProgress(0.6)).toBe(2);
    expect(stageForProgress(0.9)).toBe(3);
    expect(dayForProgress(0)).toBe(1);
    expect(dayForProgress(1)).toBe(30);
    let previous = 0;
    for (let p = 0; p <= 1.0001; p += 0.005) {
      const day = dayForProgress(p);
      expect(day).toBeGreaterThanOrEqual(previous);
      const stage = trainingStages[stageForProgress(p)];
      if (p >= journeyTimeline.stages[0][0]) {
        expect(day).toBeGreaterThanOrEqual(stage.firstDay);
        expect(day).toBeLessThanOrEqual(stage.lastDay);
      }
      previous = day;
    }
  });
});

describe('3D route', () => {
  const position = new THREE.Vector3();
  const facing = new THREE.Vector3();

  it('is one continuous path: every segment starts where the previous one ends', () => {
    for (let i = 1; i < segments.length; i += 1) {
      const end = segments[i - 1].curve.getPointAt(1);
      const start = segments[i].curve.getPointAt(0);
      expect(end.distanceTo(start)).toBeLessThan(0.01);
    }
  });

  it('keeps the car facing the same way across segment joins (no sudden turns)', () => {
    for (let i = 1; i < SEGMENT_COUNT; i += 1) {
      poseAt(i - 0.0005, position, facing);
      const before = facing.clone();
      poseAt(i + 0.0005, position, facing);
      expect(before.angleTo(facing)).toBeLessThan(0.08);
    }
  });

  it('reverses into the parking bay nose-out', () => {
    poseAt(2.999, position, facing);
    expect(facing.x).toBeGreaterThan(0.95);
  });

  it('drives on the left of two-way roads, as in India', () => {
    poseAt(5.5, position, facing);
    expect(position.x).toBeCloseTo(-1.8);
    expect(facing.z).toBeLessThan(-0.99);
  });

  it('climbs the hill and comes back down', () => {
    expect(hillY(HILL.start + 1)).toBe(0);
    expect(hillY((HILL.top + HILL.crestEnd) / 2)).toBeCloseTo(HILL.height);
    expect(hillY(HILL.end - 1)).toBe(0);
    poseAt(7.999, position, facing);
    expect(position.y).toBeGreaterThan(1);
  });
});

describe('business information rules', () => {
  it('preserves the 11-digit number exactly as supplied and does not link it', () => {
    expect(business.phones[0]).toMatchObject({ supplied: '91777740549', display: '91777740549', tel: null, whatsapp: null });
  });

  it('links only the two valid 10-digit mobiles', () => {
    const linked = business.phones.filter((phone) => phone.tel);
    expect(linked.map((phone) => phone.tel)).toEqual(['+918522810549', '+919000656197']);
    expect(business.whatsapp.primary.id).toBe('918522810549');
    expect(business.whatsapp.alternative.id).toBe('919000656197');
  });
});
