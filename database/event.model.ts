import { Document, Model, Schema, model, models } from "mongoose";

export type EventMode = "online" | "offline" | "hybrid";

export interface IEvent {
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string;
  time: string;
  mode: EventMode;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface EventDocument extends IEvent, Document {}

// Shared validator for required strings: rejects empty/whitespace-only values.
const nonEmptyString = {
  validator: (value: string) => value.trim().length > 0,
  message: "Value must not be empty",
};

// Shared validator for required string arrays: rejects empty/whitespace-only entries.
const nonEmptyStringArray = {
  validator: (value: string[]) =>
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => item.trim().length > 0),
  message: "List must contain at least one non-empty value",
};

/** Slugifies a title: lowercases, strips diacritics/symbols, hyphenates whitespace. */
function slugify(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics (e.g. é -> e)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Normalizes a free-form date string to ISO 8601 (YYYY-MM-DD). Throws if unparsable. */
function normalizeDate(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date: "${date}"`);
  }
  return parsed.toISOString().split("T")[0];
}

/** Normalizes a time string (e.g. "9:00 AM", "14:30") to 24-hour "HH:mm". Throws if unparsable. */
function normalizeTime(time: string): string {
  const trimmed = time.trim();

  const twelveHour = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (twelveHour) {
    const [, rawHour, minute, meridiem] = twelveHour;
    let hour = parseInt(rawHour, 10);
    if (hour < 1 || hour > 12) throw new Error(`Invalid time: "${time}"`);

    if (meridiem.toUpperCase() === "PM" && hour !== 12) hour += 12;
    if (meridiem.toUpperCase() === "AM" && hour === 12) hour = 0;

    return `${String(hour).padStart(2, "0")}:${minute}`;
  }

  const twentyFourHour = trimmed.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (twentyFourHour) {
    const [, hour, minute] = twentyFourHour;
    return `${hour.padStart(2, "0")}:${minute}`;
  }

  throw new Error(`Invalid time: "${time}"`);
}

const eventSchema = new Schema<EventDocument>(
  {
    title: { type: String, required: true, trim: true, validate: nonEmptyString },
    // Not marked `required`: Mongoose runs schema validation *before* pre("save")
    // hooks, so the slug wouldn't exist yet on first save. The pre-save hook
    // guarantees it's always set from `title` before the document is persisted.
    slug: { type: String, unique: true },
    description: { type: String, required: true, trim: true, validate: nonEmptyString },
    overview: { type: String, required: true, trim: true, validate: nonEmptyString },
    image: { type: String, required: true, trim: true, validate: nonEmptyString },
    venue: { type: String, required: true, trim: true, validate: nonEmptyString },
    location: { type: String, required: true, trim: true, validate: nonEmptyString },
    date: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    mode: { type: String, required: true, enum: ["online", "offline", "hybrid"] },
    audience: { type: String, required: true, trim: true, validate: nonEmptyString },
    agenda: { type: [String], required: true, validate: nonEmptyStringArray },
    organizer: { type: String, required: true, trim: true, validate: nonEmptyString },
    tags: { type: [String], required: true, validate: nonEmptyStringArray },
  },
  { timestamps: true },
);

// Mongoose 9's pre("save") hooks are async/await-only (no `next` callback);
// throwing inside the hook aborts the save and rejects with that error.
eventSchema.pre("save", function () {
  // Only regenerate the slug when the title is new or has changed.
  if (this.isModified("title")) {
    this.slug = slugify(this.title);
  }

  // Normalize date/time on every save so stored values stay consistently formatted.
  this.date = normalizeDate(this.date);
  this.time = normalizeTime(this.time);
});

export const Event: Model<EventDocument> =
  (models.Event as Model<EventDocument>) || model<EventDocument>("Event", eventSchema);

export default Event;
