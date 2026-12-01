/**
 * Lijn 3: welke letters en woordstructuren per thema aan bod zijn geweest.
 * Puur: geen DOM. Bronnen en onzekerheden: IMPLEMENTATION_PLAN.md §2.2.
 *
 * Lezen en spellen lopen niet gelijk op: de meeste letters worden een thema later
 * gespeld dan gelezen. Daarom houdt elk thema twee sets bij.
 */
import { isGrapheme } from './graphemes';

export type Structure = 'mk' | 'km' | 'mkm' | 'mmkm' | 'mkmm' | 'mmkmm' | 'mkmmm' | 'mmmkm';

export interface Theme {
  /** Nieuwe letters bij lezen in dit thema. */
  read: readonly string[];
  /** Nieuwe letters bij spellen in dit thema. */
  spell: readonly string[];
  /** Nieuwe woordstructuren bij lezen / spellen. */
  readStructures: readonly Structure[];
  spellStructures: readonly Structure[];
  /** In dit thema komen eind-b/-d als leesmoeilijkheid. */
  finalBD?: boolean;
}

export type Edition = 'e1' | 'nieuw';
/** 'veilig' = standaard zolang de ouder nog niets heeft gekozen. */
export type EditionChoice = Edition | 'veilig';

const BASIC: readonly Structure[] = ['mk', 'km', 'mkm'];
const T = (read: string, spell: string, readStructures: readonly Structure[] = [], spellStructures: readonly Structure[] = [], finalBD = false): Theme => ({
  read: read.split(' ').filter(Boolean),
  spell: spell.split(' ').filter(Boolean),
  readStructures,
  spellStructures,
  finalBD,
});

/**
 * Editie 1 (12 thema's): nagekeken tegen het Malmberg-doelenoverzicht (lezen basis / spelling).
 * Index 0 = thema 1. De spelling van j, ch, ng en nk staat niet in de bron (stopt bij thema 7);
 * die letters worden pas gespeld als de ouder ze aanzet.
 */
const EDITION_1: readonly Theme[] = [
  T('r d i k aa n e s', 'r d i k aa n', BASIC, BASIC),
  T('b oo m ee t a ie', 'e s b oo m ee'),
  T('l u o p oe h ei', 't a ie l u o'),
  T('w g eu f au', 'p oe h ei w', ['mmkm', 'mkmm'], ['mmkm', 'mkmm']),
  T('ij v ui sch uu z', 'g eu f au ij'),
  T('ou j ch ng nk', 'v ui sch uu z ou', ['mmkmm']),
  T('', '', ['mkmmm', 'mmmkm'], [], true),
];

/**
 * Nieuwe editie (instapweek + 8 thema's): alleen van aapnootlees.nl, niet bij Malmberg
 * nagekeken. Index 0 = instapweek, 1 = thema 1, … Aanname tot de ouder het anders weet:
 * spellen = lezen van het vorige thema; alleen mk/km/mkm tot alle letters gehad zijn.
 */
const NEW_READ = ['i n k', 's ee t l e d aa r oo m', 'b a ie u o p oe w ei', 'h eu g f au ij v ui', 'sch uu z ou j ch ng nk'];
const EDITION_NEW: readonly Theme[] = NEW_READ.map((read, i) =>
  T(read, i === 0 ? '' : NEW_READ[i - 1], i === 0 ? BASIC : i === 4 ? ['mmkm', 'mkmm'] : [], i === 0 ? BASIC : []),
);

export const EDITIONS: Record<Edition, { label: string; themes: readonly Theme[]; firstThemeNumber: number }> = {
  e1: { label: 'Lijn 3 editie 1 (12 thema’s)', themes: EDITION_1, firstThemeNumber: 1 },
  nieuw: { label: 'Lijn 3 nieuwe editie (instapweek + 8 thema’s)', themes: EDITION_NEW, firstThemeNumber: 0 },
};

/**
 * Veilige standaard: wat in beide edities t/m thema 3 zeker gelezen wordt
 * (editie 1 t/m thema 3) en de spelling van editie 1 t/m thema 3; alleen mk/km/mkm.
 */
const SAFE: Theme = T(
  'r d i k aa n e s b oo m ee t a ie l u o p oe h ei',
  'r d i k aa n e s b oo m ee t a ie l u o',
  BASIC,
  BASIC,
);

export interface CurriculumChoice {
  edition: EditionChoice;
  /** Themanummer zoals in de klas (editie 1: 1–12; nieuw: 0 = instapweek … 8). */
  theme: number;
  /** Losse letters die de ouder extra aan of juist uit zet. */
  extraOn?: readonly string[];
  extraOff?: readonly string[];
}

export const DEFAULT_CURRICULUM: CurriculumChoice = { edition: 'veilig', theme: 3 };

export interface Known {
  read: ReadonlySet<string>;
  spell: ReadonlySet<string>;
  readStructures: ReadonlySet<Structure>;
  spellStructures: ReadonlySet<Structure>;
  /** Eind-b/-d mag in leesopdrachten. */
  finalBDInReading: boolean;
}

/** Alles wat t/m het gekozen thema aan bod is geweest. */
export function known(choice: CurriculumChoice): Known {
  const themes = choice.edition === 'veilig' ? [SAFE] : themesUpTo(choice.edition, choice.theme);
  const read = new Set<string>();
  const spell = new Set<string>();
  const readStructures = new Set<Structure>();
  const spellStructures = new Set<Structure>();
  let finalBD = false;
  for (const t of themes) {
    t.read.forEach((g) => read.add(g));
    t.spell.forEach((g) => spell.add(g));
    t.readStructures.forEach((s) => readStructures.add(s));
    t.spellStructures.forEach((s) => spellStructures.add(s));
    finalBD ||= !!t.finalBD;
  }
  for (const g of (choice.extraOn ?? []).filter(isGrapheme)) {
    read.add(g);
    spell.add(g);
  }
  for (const g of choice.extraOff ?? []) {
    read.delete(g);
    spell.delete(g);
  }
  return { read, spell, readStructures, spellStructures, finalBDInReading: finalBD };
}

function themesUpTo(edition: Edition, theme: number): readonly Theme[] {
  const { themes, firstThemeNumber } = EDITIONS[edition];
  const count = Math.max(0, Math.min(themes.length, theme - firstThemeNumber + 1));
  return themes.slice(0, count);
}

/** Geldige themanummers per editie (voor de keuzelijst van de ouder). */
export function themeNumbers(edition: Edition): number[] {
  const { firstThemeNumber } = EDITIONS[edition];
  const last = edition === 'e1' ? 12 : 8;
  return Array.from({ length: last - firstThemeNumber + 1 }, (_, i) => firstThemeNumber + i);
}

/** Zet onbekende of kapotte opgeslagen data om naar een geldige keuze. */
export function parseCurriculum(raw: unknown): CurriculumChoice {
  if (!raw || typeof raw !== 'object') return DEFAULT_CURRICULUM;
  const d = raw as Record<string, unknown>;
  const edition = d.edition === 'e1' || d.edition === 'nieuw' || d.edition === 'veilig' ? d.edition : null;
  if (!edition) return DEFAULT_CURRICULUM;
  const theme = typeof d.theme === 'number' && Number.isInteger(d.theme) ? d.theme : DEFAULT_CURRICULUM.theme;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && isGrapheme(x)) : []);
  if (edition !== 'veilig' && !themeNumbers(edition).includes(theme)) return { edition, theme: themeNumbers(edition)[0] };
  return { edition, theme, extraOn: list(d.extraOn), extraOff: list(d.extraOff) };
}
