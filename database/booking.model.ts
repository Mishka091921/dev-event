import {
  Document,
  Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";
import Event from "./event.model";

export interface IBooking {
  eventId: Types.ObjectId;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDocument extends IBooking, Document {}

// RFC 5322-ish, pragmatic email check (avoids pulling in a validator dependency).
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const bookingSchema = new Schema<BookingDocument>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (value: string) => EMAIL_REGEX.test(value),
        message: (props: { value: string }) => `"${props.value}" is not a valid email`,
      },
    },
  },
  { timestamps: true },
);

// Speeds up the common "find all bookings for an event" query.
bookingSchema.index({ eventId: 1 });

// Mongoose 9's pre("save") hooks are async/await-only (no `next` callback);
// throwing inside the hook aborts the save and rejects with that error.
bookingSchema.pre("save", async function () {
  // Only re-check when eventId is set/changed, so updates that don't touch it skip the lookup.
  if (!this.isModified("eventId")) {
    return;
  }

  const eventExists = await Event.exists({ _id: this.eventId });
  if (!eventExists) {
    throw new Error(`Event with id "${this.eventId.toString()}" does not exist`);
  }
});

export const Booking: Model<BookingDocument> =
  (models.Booking as Model<BookingDocument>) ||
  model<BookingDocument>("Booking", bookingSchema);

export default Booking;
