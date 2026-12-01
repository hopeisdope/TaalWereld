import { describe, expect, it } from 'vitest';
import { ADAPTIVE_RULES, anchorMode, effectiveStep, INITIAL_BD, localDay, nextDay, parseBd, recordFirstAttempt, reportPercent, type BdState } from '../src/state/bd';
import type { Step } from '../src/lang/generate';

const DAY = '2026-11-30';
const play = (s: BdState, outcomes: boolean[], step: Step = s.step, day = DAY) => outcomes.reduce((acc, ok) => recordFirstAttempt(acc, ok, step, day), s);
const times = (n: number, v: boolean) => Array<boolean>(n).fill(v);

describe('b/d-stappen', () => {
  it('nooit een stap op één antwoord; pas na 10 opdrachten met ≥ 8 goed', () => {
    let s = play(INITIAL_BD, times(9, true));
    expect(s.step).toBe(1);
    s = play(s, [true]);
    expect(s.step).toBe(2);
    expect(s.inStep).toBe(0);
  });

  it('7 van 10 goed is nog niet genoeg', () => {
    const s = play(INITIAL_BD, [...times(3, false), ...times(7, true)]);
    expect(s.step).toBe(1);
  });

  it('stap 2 (alleen b) begint op zijn vroegst de volgende kalenderdag', () => {
    const s = play(INITIAL_BD, times(10, true));
    expect(s.step2From).toBe('2026-12-01');
    expect(effectiveStep(s, 5, DAY)).toBe(1);
    expect(effectiveStep(s, 5, '2026-12-01')).toBe(2);
  });

  it('terugval naar stap 1 door de datum telt niet mee voor de stap van het kind', () => {
    let s = play(INITIAL_BD, times(10, true));
    s = play(s, times(10, true), 1);
    expect(s.step).toBe(2);
    expect(s.inStep).toBe(0);
    expect(s.report.length).toBe(ADAPTIVE_RULES.reportWindow);
  });

  it('stap terug pas bij < 5 van de laatste 10 (niet op 2 fouten)', () => {
    let s: BdState = { ...INITIAL_BD, step: 3 };
    s = play(s, times(2, false));
    expect(s.step).toBe(3);
    s = play(s, [...times(5, true), ...times(3, false)]);
    expect(s.step).toBe(3); // 5 van 10 goed: blijft
    s = play({ ...INITIAL_BD, step: 3 }, [...times(4, true), ...times(6, false)]);
    expect(s.step).toBe(2);
  });

  it('nooit voorbij stap 5 of onder stap 1', () => {
    expect(play({ ...INITIAL_BD, step: 5 }, times(30, true)).step).toBe(5);
    expect(play(INITIAL_BD, times(30, false)).step).toBe(1);
  });

  it('thema zonder b of zonder woorden begrenst de gespeelde stap', () => {
    expect(effectiveStep({ ...INITIAL_BD, step: 4 }, 3, DAY)).toBe(3);
    expect(effectiveStep({ ...INITIAL_BD, step: 2 }, 1, DAY)).toBe(1);
    expect(effectiveStep({ ...INITIAL_BD, step: 2 }, 0, DAY)).toBe(0);
  });

  it('de ouder kan een stap vastzetten; dan verandert de stap niet', () => {
    const s = { ...INITIAL_BD, locked: 4 as Step };
    expect(effectiveStep(s, 5, DAY)).toBe(4);
    const after = play(s, times(10, true), 4);
    expect(after.step).toBe(1);
    expect(after.locked).toBe(4);
  });
});

describe('het anker (het bed)', () => {
  it('stap 1–3 altijd in beeld, stap 4–5 via de knop', () => {
    expect(anchorMode(INITIAL_BD, 1)).toBe('fixed');
    expect(anchorMode(INITIAL_BD, 3)).toBe('fixed');
    expect(anchorMode(INITIAL_BD, 4)).toBe('button');
  });

  it('na 2 fouten op rij in stap 4–5 staat het anker 3 opdrachten vast in beeld', () => {
    let s: BdState = { ...INITIAL_BD, step: 4 };
    s = play(s, [false, false]);
    expect(anchorMode(s, 4)).toBe('fixed');
    s = play(s, [true, true]);
    expect(anchorMode(s, 4)).toBe('fixed');
    s = play(s, [true]);
    expect(anchorMode(s, 4)).toBe('button');
  });

  it('in stap 1–3 zetten fouten het anker niet "vast" (het staat er al)', () => {
    const s = play(INITIAL_BD, [false, false]);
    expect(s.anchorHold).toBe(0);
  });
});

describe('rapport en opslag', () => {
  it('% goed van de laatste 20, pas vanaf 5 opdrachten', () => {
    expect(reportPercent(play(INITIAL_BD, times(4, true)))).toBeNull();
    expect(reportPercent(play(INITIAL_BD, [true, true, true, false]))).toBeNull();
    expect(reportPercent(play(INITIAL_BD, [...times(3, true), ...times(2, false)]))).toBe(60);
  });

  it('kapotte opslag → beginstand; geldige opslag blijft gelijk', () => {
    expect(parseBd(null)).toEqual(INITIAL_BD);
    expect(parseBd({ step: 9, recent: 'x' })).toEqual(INITIAL_BD);
    const s = play(INITIAL_BD, [...times(10, true), true, false]);
    expect(parseBd(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('datums', () => {
    expect(nextDay('2026-12-31')).toBe('2027-01-01');
    expect(localDay(new Date(2026, 1, 3, 23, 59))).toBe('2026-02-03');
  });
});
