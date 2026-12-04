import mongoose from "mongoose";

export const ROLES = { CUSTOMER: "customer", ADMIN: "admin" };
export const CUSTOMER_TYPES = { RETAIL: "retail", WHOLESALE: "wholesale" };

const addressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    zone: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.CUSTOMER },
    phone: { type: String, trim: true },
    businessName: { type: String, trim: true, maxlength: 120 },
    address: addressSchema,
    // El admin puede pasar un cliente a mayorista para darle otros precios
    customerType: {
      type: String,
      enum: Object.values(CUSTOMER_TYPES),
      default: CUSTOMER_TYPES.RETAIL,
    },
    ageConfirmedAt: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    // Notas internas del dueño sobre el cliente. Nunca se envían al cliente.
    adminNotes: { type: String, trim: true, maxlength: 1000, select: false },
  },
  { timestamps: true }
);

userSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model("User", userSchema);
