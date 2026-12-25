import { z } from "zod";
import { isPhoneOf, phoneSchema } from "@/lib/phone";

/**
 * A delivery address as the API takes it: the country, its state code (regionCode, from
 * GET /store/locale address.states) and a city id from the dropdowns. The phone goes as
 * E.164 (+923001234567, +12025550123) and must be a number of the address's country.
 */
export const checkoutAddressFields = {
  countryCode: z.string("Choose a country").trim().length(2, "Choose a country"),
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  phone: phoneSchema,
  line1: z.string().trim().min(3, "Enter your street address").max(200),
  line2: z.string().trim().max(200).optional(),
  regionCode: z.string("Choose a province or state").trim().min(1, "Choose a province or state"),
  // A disabled select (no province yet) isn't submitted at all.
  cityId: z.string("Choose a city").trim().min(1, "Choose a city"),
  postalCode: z.string().trim().max(12).optional(),
};

export const addressSchema = z.object(checkoutAddressFields).refine((a) => isPhoneOf(a.phone, a.countryCode), {
  path: ["phone"],
  message: "Enter a mobile number from the delivery country",
});

export const checkoutSchema = z.object({
  paymentMethod: z.enum(["COD", "CARD"], "Choose a payment method"),
  email: z.union([z.literal(""), z.email("Enter a valid email")]).optional(),
  /** The delivery country (header "Deliver to"); the API's checkout market. */
  market: z.string("Choose where to deliver").trim().length(2, "Choose where to deliver"),
  /** A saved address id, or "new" for the address fields. */
  addressId: z.string().min(1, "Choose a delivery address"),
});
