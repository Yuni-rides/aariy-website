import { z } from "zod";
import { phoneSchema } from "@/lib/phone";

/** The API wants a Pakistani mobile as written locally: +923001234567 → 03001234567. */
const pkMobile = phoneSchema.refine((e164) => e164.startsWith("+92"), "Enter a Pakistani mobile number").transform((e164) => `0${e164.slice(3)}`);

/** A delivery address as the API takes it (province code + city id from the dropdowns). */
export const checkoutAddressFields = {
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  phone: pkMobile,
  line1: z.string().trim().min(3, "Enter your street address").max(200),
  line2: z.string().trim().max(200).optional(),
  regionCode: z.string("Choose a province").trim().min(1, "Choose a province"),
  // A disabled select (no province yet) isn't submitted at all.
  cityId: z.string("Choose a city").trim().min(1, "Choose a city"),
  postalCode: z.string().trim().max(12).optional(),
};

export const addressSchema = z.object(checkoutAddressFields);

export const checkoutSchema = z.object({
  paymentMethod: z.enum(["COD", "CARD"], "Choose a payment method"),
  email: z.union([z.literal(""), z.email("Enter a valid email")]).optional(),
  /** A saved address id, or "new" for the address fields. */
  addressId: z.string().min(1, "Choose a delivery address"),
});
