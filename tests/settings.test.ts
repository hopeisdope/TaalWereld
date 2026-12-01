import { describe, expect, it } from 'vitest';
import { DEFAULT_CURRICULUM } from '../src/lang/curriculum';
import { INITIAL_BD } from '../src/state/bd';
import { known } from '../src/lang/curriculum';
import { answerKey, answerSide, buildRound, orderOk, type Step } from '../src/lang/generate';
import { dailyDue, DEFAULT_SETTINGS, INITIAL_PROGRESS, parseProgress, parseSettings, rememberAnswer, starsFor } from '../src/state/settings';

describe('instellingen en voortgang', () => {
  it('kapotte of lege opslag → standaard', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('x')).toEqual(DEFAULT_SETTINGS);
    expect(parseProgress(undefined)).toEqual(INITIAL_PROGRESS);
    expect(parseProgress({ bricks: -3, bd: 'kapot', lastSides: ['left', 'boven'] })).toEqual({ ...INITIAL_PROGRESS, lastSides: ['left'] });
  });

  it('geldige data blijft gelijk na opslaan en terugladen', () => {
    const settings = { sound: false, curriculum: { edition: 'e1' as const, theme: 3, extraOn: [], extraOff: [] }, curriculumChosen: true, approvedPictures: ['dak'], seenDemos: ['hunt-d'], dailyRound: true, lastDaily: '2026-12-01' };
    expect(parseSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
    const progress = { bd: { ...INITIAL_BD, step: 3 as const }, bricks: 4, lastKeys: ['b2', 'b1'], lastSides: [], lastWords: ['doos'] };
    expect(parseProgress(JSON.parse(JSON.stringify(progress)))).toEqual(progress);
  });

  it('nog niet gekozen editie → veilige standaard', () => {
    expect(parseSettings({}).curriculum).toEqual(DEFAULT_CURRICULUM);
    expect(parseSettings({}).curriculumChosen).toBe(false);
  });

  it('sterren: altijd minstens één', () => {
    expect(starsFor(0)).toBe(3);
    expect(starsFor(1)).toBe(3);
    expect(starsFor(3)).toBe(2);
    expect(starsFor(99)).toBe(1);
  });
});

describe('antwoorden onthouden over rondes heen', () => {
  let seed = 11;
  const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  it('stap 1–5: met de bewaarde staart herhaalt geen nieuwe ronde de vorige (stap 1–3) of breekt de volgorde-regels (stap 4–5)', () => {
    const k = known({ edition: 'e1', theme: 6 });
    for (const step of [1, 2, 3, 4, 5] as Step[]) {
      let progress = INITIAL_PROGRESS;
      const keys: string[] = [];
      const sides: string[] = [];
      for (let round = 0; round < 200; round++) {
        // Na elke ronde opslaan en terugladen, zoals de app doet.
        progress = parseProgress(JSON.parse(JSON.stringify(progress)));
        const tasks = buildRound(step, 6, { known: k, rng, previousKeys: progress.lastKeys, previousSides: progress.lastSides, previousWords: progress.lastWords });
        for (const t of tasks) {
          progress = rememberAnswer(progress, t);
          keys.push(answerKey(t));
          const side = answerSide(t);
          if (side) sides.push(side);
        }
      }
      if (step <= 3) for (let i = 1; i < keys.length; i++) expect(keys[i], `stap ${step}`).not.toBe(keys[i - 1]);
      else {
        expect(orderOk(keys), `stap ${step}`).toBe(true);
        expect(orderOk(sides), `stap ${step}`).toBe(true);
      }
    }
  });
});

describe('dagelijks rondje', () => {
  it('één keer per dag; uit te zetten door de ouder', () => {
    expect(dailyDue(DEFAULT_SETTINGS, '2026-12-01')).toBe(true);
    expect(dailyDue({ ...DEFAULT_SETTINGS, lastDaily: '2026-12-01' }, '2026-12-01')).toBe(false);
    expect(dailyDue({ ...DEFAULT_SETTINGS, lastDaily: '2026-11-30' }, '2026-12-01')).toBe(true);
    expect(dailyDue({ ...DEFAULT_SETTINGS, dailyRound: false }, '2026-12-01')).toBe(false);
    expect(parseSettings({ lastDaily: 'gisteren' }).lastDaily).toBeUndefined();
  });
});
