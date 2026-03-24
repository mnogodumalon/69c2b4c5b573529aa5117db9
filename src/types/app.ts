// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Schadensmeldung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    standort?: GeoLocation; // { lat, long, info }
    strasse?: string;
    hausnummer?: string;
    postleitzahl?: string;
    ort?: string;
    schadensart?: LookupValue;
    schweregrad?: LookupValue;
    beschreibung?: string;
    fotos?: string;
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    meldedatum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  SCHADENSMELDUNG: '69c2b4b461c6bdf9e2836884',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  schadensmeldung: {
    schadensart: [{ key: "riss_asphalt", label: "Riss im Asphalt" }, { key: "abgesenkter_bordstein", label: "Abgesenkter Bordstein" }, { key: "beschaedigter_gehweg", label: "Beschädigter Gehweg" }, { key: "schlagloch", label: "Schlagloch" }, { key: "beschaedigte_markierung", label: "Beschädigte Fahrbahnmarkierung" }, { key: "aufgebrochene_pflasterung", label: "Aufgebrochene Pflasterung" }, { key: "wassereinbruch", label: "Wassereinbruch / Überschwemmung" }, { key: "sonstiges", label: "Sonstiges" }],
    schweregrad: [{ key: "gering", label: "Gering (keine unmittelbare Gefahr)" }, { key: "mittel", label: "Mittel (Beeinträchtigung des Verkehrs)" }, { key: "hoch", label: "Hoch (Gefahr für Verkehrsteilnehmer)" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'schadensmeldung': {
    'standort': 'geo',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'ort': 'string/text',
    'schadensart': 'lookup/select',
    'schweregrad': 'lookup/radio',
    'beschreibung': 'string/textarea',
    'fotos': 'file',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'meldedatum': 'date/datetimeminute',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateSchadensmeldung = StripLookup<Schadensmeldung['fields']>;