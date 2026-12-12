/** A translation: every interface string, and each event's place, title and text by event id. */
export interface Locale {
  ui: Record<string, string>;
  ev: Record<string, [place: string, title: string, text: string]>;
}
