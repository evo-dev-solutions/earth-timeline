import ar from './ar';
import de from './de';
import es from './es';
import it from './it';
import ja from './ja';
import no from './no';
import pt from './pt';
import sv from './sv';
import zh from './zh';
import type { Locale } from './types';

/** The ten languages beyond English and French. Latin American Spanish shares the Spanish text. */
export const LOCALES = { es, 'es-419': es, pt, it, de, sv, no, ar, ja, zh } satisfies Record<string, Locale>;
export type ExtraLang = keyof typeof LOCALES;
