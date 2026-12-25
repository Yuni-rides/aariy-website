"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { routes } from "@/config/routes";
import { clearSessionToken, setSession } from "@/lib/session";
import { mergeGuestCart, requestOtp, syncWishlist, verifyOtp } from "@/services";

export type OtpState =
  | { step: "email"; email?: string; error?: string }
  | {
      step: "code";
      email: string;
      expiresInSeconds: number;
      error?: string;
      resent?: boolean;
    };

const emailSchema = z
  .email("Enter a valid email address")
  .transform((v) => v.trim().toLowerCase());

function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//")
    ? next
    : routes.account();
}

export async function otpAction(
  prev: OtpState,
  formData: FormData,
): Promise<OtpState> {
  const intent = formData.get("intent");

  if (intent === "change-email") return { step: "email", email: prev.email };

  if (prev.step === "email" || intent === "resend") {
    const raw =
      prev.step === "code"
        ? prev.email
        : String(formData.get("email") ?? "").trim();
    const email = emailSchema.safeParse(raw);
    if (!email.success)
      return {
        step: "email",
        email: raw,
        error: email.error.issues[0].message,
      };
    try {
      // The OTP API takes only the email; the newsletter tick is not sent yet.
      const { expiresInSeconds } = await requestOtp(email.data);
      return {
        step: "code",
        email: email.data,
        expiresInSeconds,
        resent: intent === "resend",
      };
    } catch {
      return {
        step: "email",
        email: raw,
        error: "We couldn't send a code right now. Please try again.",
      };
    }
  }

  const code = z
    .string()
    .regex(/^\d{6}$/)
    .safeParse(String(formData.get("code") ?? "").trim());
  if (!code.success)
    return { ...prev, resent: false, error: "Enter the 6-digit code" };

  let token: string;
  try {
    const session = await verifyOtp(prev.email, code.data);
    await setSession(session);
    token = session.token;
  } catch {
    return {
      ...prev,
      resent: false,
      error: "That code is incorrect or has expired.",
    };
  }
  await carryOverGuestData(formData, token);
  redirect(safeNext(formData.get("next")));
}

export async function signOutAction() {
  await clearSessionToken();
  redirect(routes.home());
}

/**
 * Right after sign-in: the guest basket joins the buyer's basket (POST /store/cart/merge) and
 * products saved as a guest go to the buyer's wishlist. A failure here must not block sign-in.
 */
async function carryOverGuestData(formData: FormData, token: string) {
  const cartToken = String(formData.get("cartToken") ?? "").slice(0, 500);
  const wishlistIds = String(formData.get("wishlistIds") ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => /^[\w-]{1,100}$/.test(id))
    .slice(0, 200);
  await Promise.all([
    cartToken ? mergeGuestCart(cartToken, token).catch((e) => console.error("[auth] cart merge failed:", e)) : null,
    wishlistIds.length ? syncWishlist(wishlistIds, token).catch((e) => console.error("[auth] wishlist sync failed:", e)) : null,
  ]);
}
