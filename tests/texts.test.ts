import { describe, expect, it } from 'vitest';
import { speakable, SPOKEN } from '../src/presentation/texts';

describe('gesproken teksten', () => {
  it('bevatten nooit een losse letter of klank (de stem zou de letternaam zeggen)', () => {
    for (const text of Object.values(SPOKEN)) expect(speakable(text), text).toBe(true);
  });

  it('herkent losse letters en medeklinkerklanken', () => {
    expect(speakable('zoek de d')).toBe(false);
    expect(speakable('b')).toBe(false);
    expect(speakable('de sch')).toBe(false);
    expect(speakable('doos')).toBe(true);
    expect(speakable('ei')).toBe(true); // een echt woord
  });
});
