/**
 * Teksten voor het kind. Tekst is altijd alleen ondersteuning: alles is ook te
 * begrijpen via beeld, beweging of de wijzende hand.
 *
 * Regel (unit-test): gesproken teksten bevatten nooit een losse letter of klank.
 * Een iPad-stem zegt bij "d" de letternaam "dee", en Lijn 3 werkt met klanken.
 * Losse klanken komen alleen uit opnames van een ouder.
 */

export const APP_NAME = 'TaalWereld';
export const PORTAL_LABEL = 'Naar alle spelletjes';
export const PLAY = 'Spelen';
export const BACK_LABEL = 'Terug';

/** Zinnen die de app hardop mag zeggen (naast losse woorden uit de woordenlijst). */
export const SPOKEN = {
  welcome: 'Hoi! Kom je met mij spelen?',
  wellDone: 'Goed zo!',
  tryAgain: 'Probeer het nog eens.',
  listen: 'Luister goed.',
  bedHint: 'Kijk naar het bed.',
} as const;

/**
 * Mag deze tekst door de iPad-stem worden uitgesproken?
 * Nee als er een los teken in staat ("d", "b") of een losse klank met
 * één medeklinker ("sch", "ng", "nk", "ch").
 */
export function speakable(text: string): boolean {
  const tokens = text.toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
  return tokens.every((t) => t.length > 1 && !['sch', 'ng', 'nk', 'ch'].includes(t));
}
