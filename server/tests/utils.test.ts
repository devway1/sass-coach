import { describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { comparePassword, hashPassword, sha256 } from '../src/utils/crypto';
import { calcCalories, calcDiscount } from '../src/utils/calc';

describe('password hashing', () => {
  it('hashes and verifies a password', async () => {
    const hash = await hashPassword('Secret@123');
    expect(hash).not.toContain('Secret@123');
    expect(await comparePassword('Secret@123', hash)).toBe(true);
    expect(await comparePassword('wrong', hash)).toBe(false);
  });
  it('produces verifiable bcrypt hashes', async () => {
    const hash = await hashPassword('abc12345');
    expect(await bcrypt.compare('abc12345', hash)).toBe(true);
  });
  it('sha256 is deterministic', () => {
    expect(sha256('token')).toBe(sha256('token'));
    expect(sha256('token')).not.toBe(sha256('token2'));
  });
});

describe('coupon discount calc', () => {
  it('percentage discount', () => {
    const r = calcDiscount(499, { type: 'PERCENTAGE', value: 10 });
    expect(r.applied).toBe(true);
    expect(r.discount).toBeCloseTo(49.9);
    expect(r.total).toBeCloseTo(449.1);
  });
  it('fixed discount never exceeds the amount', () => {
    const r = calcDiscount(100, { type: 'FIXED', value: 250 });
    expect(r.discount).toBe(100);
    expect(r.total).toBe(0);
  });
  it('respects minimum amount', () => {
    const r = calcDiscount(50, { type: 'PERCENTAGE', value: 10, minAmount: 100 });
    expect(r.applied).toBe(false);
    expect(r.total).toBe(50);
  });
  it('no coupon = no discount', () => {
    expect(calcDiscount(200, null)).toEqual({ discount: 0, total: 200, applied: false });
  });
});

describe('calorie calc (Mifflin-St Jeor)', () => {
  it('male BMR/TDEE', () => {
    const r = calcCalories({ age: 30, weightKg: 90, heightCm: 180, gender: 'MALE', activity: 'MODERATE' });
    // BMR = 10*90 + 6.25*180 - 5*30 + 5 = 1880
    expect(r.bmr).toBe(1880);
    expect(r.tdee).toBe(Math.round(1880 * 1.55));
  });
  it('fat loss target is TDEE - 500 with a 1200 floor', () => {
    const r = calcCalories({ age: 40, weightKg: 60, heightCm: 160, gender: 'FEMALE', activity: 'SEDENTARY', goal: 'FAT_LOSS' });
    expect(r.targetCalories).toBeGreaterThanOrEqual(1200);
  });
  it('macros are non-negative and consistent', () => {
    const r = calcCalories({ age: 25, weightKg: 80, heightCm: 175, gender: 'MALE', activity: 'ACTIVE', goal: 'MUSCLE_GAIN' });
    expect(r.proteinG).toBe(160);
    expect(r.carbsG).toBeGreaterThanOrEqual(0);
    expect(r.fatsG).toBeGreaterThan(0);
  });
});
