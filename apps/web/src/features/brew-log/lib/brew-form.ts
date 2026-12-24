import type {
  BrewLog,
  BrewLogDetailsInput,
  BrewMethod,
  CoffeeFormat,
  UpdateBrewLogInput,
} from '@/lib/api/types';

/** The form as typed: text stays text until it is saved. */
export interface BrewFormValues {
  brewMethod: BrewMethod | null;
  /** The method was filled in from the coffee's format, not chosen, so it may change with it. */
  methodIsAuto: boolean;
  rating: number | null;
  /** `YYYY-MM-DDTHH:mm` in the user's own time zone, as `<input type="datetime-local">` uses. */
  brewedAt: string;
  tastingNotes: string;
  coffeeDoseGrams: string;
  waterAmountMl: string;
  waterTempCelsius: string;
  brewMinutes: string;
  brewSeconds: string;
  grindSize: string;
}

export type BrewFormErrors = Partial<
  Record<
    | 'coffee'
    | 'brewMethod'
    | 'rating'
    | 'brewedAt'
    | 'coffeeDoseGrams'
    | 'waterAmountMl'
    | 'waterTempCelsius'
    | 'brewTime',
    string
  >
>;

/** Same limits as the API's `CreateBrewLogDto`. */
export const NOTES_MAX = 2000;
export const GRIND_SIZE_MAX = 50;
const MAX_BREW_SECONDS = 48 * 60 * 60;
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const EARLIEST_BREW = Date.UTC(1900, 0, 2);

export function toLocalInput(date: Date): string {
  const pad = (value: number, length = 2) => String(value).padStart(length, '0');
  const day = [pad(date.getFullYear(), 4), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function emptyBrewForm(now = new Date()): BrewFormValues {
  return {
    brewMethod: null,
    methodIsAuto: false,
    rating: null,
    brewedAt: toLocalInput(now),
    tastingNotes: '',
    coffeeDoseGrams: '',
    waterAmountMl: '',
    waterTempCelsius: '',
    brewMinutes: '',
    brewSeconds: '',
    grindSize: '',
  };
}

export function brewFormFromLog(log: BrewLog): BrewFormValues {
  const text = (value: number | string | null) => (value === null ? '' : String(value));
  const time = log.brewTimeSeconds;
  return {
    brewMethod: log.brewMethod,
    methodIsAuto: false,
    rating: log.rating,
    brewedAt: toLocalInput(new Date(log.brewedAt)),
    tastingNotes: text(log.tastingNotes),
    coffeeDoseGrams: text(log.coffeeDoseGrams),
    waterAmountMl: text(log.waterAmountMl),
    waterTempCelsius: text(log.waterTempCelsius),
    brewMinutes: time === null || time < 60 ? '' : String(Math.floor(time / 60)),
    brewSeconds: time === null || (time >= 60 && time % 60 === 0) ? '' : String(time % 60),
    grindSize: text(log.grindSize),
  };
}

/** Instant coffee is brewed as instant; moving on to beans takes that guess back. */
export function withCoffeeFormat(
  form: BrewFormValues,
  format: CoffeeFormat | null,
): BrewFormValues {
  if (format === 'INSTANT') {
    return form.brewMethod === 'INSTANT'
      ? form
      : { ...form, brewMethod: 'INSTANT', methodIsAuto: true };
  }
  return form.methodIsAuto ? { ...form, brewMethod: null, methodIsAuto: false } : form;
}

/** NaN for text that isn't a plain number. Accepts a decimal comma, which some keypads type. */
function parseNumber(text: string): number | null {
  const value = text.trim().replace(',', '.');
  if (value === '') return null;
  return /^(\d+\.?\d*|\.\d+)$/.test(value) ? Number(value) : NaN;
}

const inRange = (value: number, min: number, max: number) => value >= min && value <= max;
const isDose = (value: number | null) => value !== null && inRange(value, 0.1, 1000);
const isWater = (value: number | null) =>
  value !== null && Number.isInteger(value) && inRange(value, 1, 10_000);

/** `1:16` or `1:16.7`, or null without both amounts. */
export function brewRatio(dose: number | null, water: number | null): string | null {
  if (!dose || !water) return null;
  return `1:${Number((water / dose).toFixed(1))}`;
}

/** Null while either amount is missing or could not be saved. */
export function formRatio(form: BrewFormValues): string | null {
  const dose = parseNumber(form.coffeeDoseGrams);
  const water = parseNumber(form.waterAmountMl);
  return isDose(dose) && isWater(water) ? brewRatio(dose, water) : null;
}

export function hasRecipe(form: BrewFormValues): boolean {
  return [
    form.coffeeDoseGrams,
    form.waterAmountMl,
    form.waterTempCelsius,
    form.brewMinutes,
    form.brewSeconds,
    form.grindSize,
  ].some((value) => value.trim() !== '');
}

/** True when an error sits in the collapsible recipe, which must then be open to be seen. */
export function hasRecipeError(errors: BrewFormErrors): boolean {
  return Boolean(
    errors.coffeeDoseGrams || errors.waterAmountMl || errors.waterTempCelsius || errors.brewTime,
  );
}

type Details = Required<BrewLogDetailsInput>;

/**
 * Checks everything except the coffee. `details` is only meaningful when there are no errors.
 * `initial` is what the form started with: an untouched date isn't checked again.
 */
export function readBrewForm(
  form: BrewFormValues,
  initial: BrewFormValues,
  now = Date.now(),
): { errors: BrewFormErrors; details: Details } {
  const errors: BrewFormErrors = {};
  if (!form.brewMethod) errors.brewMethod = 'Choose how you brewed it.';
  if (form.rating === null) errors.rating = 'Give this cup a rating.';

  const brewedAt = new Date(form.brewedAt);
  if (form.brewedAt !== initial.brewedAt) {
    const time = brewedAt.getTime();
    if (Number.isNaN(time)) errors.brewedAt = 'Enter a date and time.';
    else if (time > now + FUTURE_TOLERANCE_MS) {
      errors.brewedAt = 'This is in the future. Choose when you had the cup.';
    } else if (time < EARLIEST_BREW) errors.brewedAt = 'Check the year.';
  }

  const dose = parseNumber(form.coffeeDoseGrams);
  if (dose !== null && !isDose(dose)) {
    errors.coffeeDoseGrams = 'Enter 0.1 to 1000 g.';
  }
  const water = parseNumber(form.waterAmountMl);
  if (water !== null && !isWater(water)) {
    errors.waterAmountMl = 'Enter a whole number, 1 to 10000 ml.';
  }
  const temperature = parseNumber(form.waterTempCelsius);
  if (temperature !== null && !(Number.isInteger(temperature) && inRange(temperature, 0, 100))) {
    errors.waterTempCelsius = 'Enter a whole number, 0 to 100 °C.';
  }

  const minutes = parseNumber(form.brewMinutes);
  const seconds = parseNumber(form.brewSeconds);
  const time = minutes === null && seconds === null ? null : (minutes ?? 0) * 60 + (seconds ?? 0);
  if (time !== null) {
    if (![minutes ?? 0, seconds ?? 0].every(Number.isInteger)) {
      errors.brewTime = 'Enter whole minutes and seconds.';
    } else if (!inRange(time, 1, MAX_BREW_SECONDS)) {
      errors.brewTime = 'Enter 1 second to 48 hours (2880 minutes).';
    }
  }

  return {
    errors,
    details: {
      brewedAt: Number.isNaN(brewedAt.getTime()) ? '' : brewedAt.toISOString(),
      tastingNotes: form.tastingNotes.trim() || null,
      coffeeDoseGrams: dose,
      waterAmountMl: water,
      waterTempCelsius: temperature,
      brewTimeSeconds: time,
      grindSize: form.grindSize.trim() || null,
    },
  };
}

/**
 * For a new log: only what was filled in. An untouched date is left out, so the server's clock
 * decides what "now" is even if the form was open for a while or this device's clock is wrong.
 */
export function newLogDetails(
  form: BrewFormValues,
  initial: BrewFormValues,
  details: Details,
): BrewLogDetailsInput {
  const { brewedAt, ...rest } = details;
  return {
    ...Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== null)),
    ...(form.brewedAt !== initial.brewedAt ? { brewedAt } : {}),
  };
}

/** For an edit: only what changed, with null for a field that was emptied. */
export function changedFields(
  log: BrewLog,
  coffeeId: string,
  form: BrewFormValues,
  details: Details,
): UpdateBrewLogInput {
  const { brewedAt, ...rest } = details;
  const changes: UpdateBrewLogInput = {};
  if (coffeeId !== log.coffee.id) changes.coffeeId = coffeeId;
  if (form.brewMethod && form.brewMethod !== log.brewMethod) changes.brewMethod = form.brewMethod;
  if (form.rating !== null && form.rating !== log.rating) changes.rating = form.rating;
  // Compared as typed: the field has no seconds, so the stored time would always look different.
  if (form.brewedAt !== toLocalInput(new Date(log.brewedAt))) changes.brewedAt = brewedAt;
  for (const field of Object.keys(rest) as (keyof typeof rest)[]) {
    if (rest[field] !== log[field]) Object.assign(changes, { [field]: rest[field] });
  }
  return changes;
}
