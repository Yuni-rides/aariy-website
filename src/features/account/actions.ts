"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { routes } from "@/config/routes";
import { checkoutAddressFields } from "@/features/checkout/lib/schema";
import { apiErrorMessage, isUnauthorized } from "@/lib/api";
import { phoneFromForm } from "@/lib/phone";
import { formValues, toFieldErrors } from "@/lib/validation";
import {
  cancelOrder,
  createReturn,
  deleteAddress,
  requestAccountDeletion,
  saveAddress,
  updateProfile,
  uploadFiles,
} from "@/services";
import type { ActionResult } from "@/types";

/** Session gone mid-form → sign in again and come back. */
function failed(error: unknown, returnTo: string, fallback: string) {
  if (isUnauthorized(error)) redirect(routes.login(returnTo));
  return apiErrorMessage(error, fallback);
}

const orderNumber = z.string().min(1).max(60);

/* Cancel */

export type CancelState = { error?: string } | null;

/** From the account order page, or the public /orders page (guests send their order token). */
export async function cancelOrderAction(_prev: CancelState, formData: FormData): Promise<CancelState> {
  const input = z
    .object({
      orderNumber,
      reason: z.string().trim().min(3, "Tell us why (at least 3 characters)").max(500),
      orderToken: z.string().min(1).max(200).optional(),
      publicPage: z.literal("1").optional(),
    })
    .safeParse({
      orderNumber: formData.get("orderNumber"),
      reason: formData.get("reason"),
      orderToken: formData.get("orderToken") || undefined,
      publicPage: formData.get("publicPage") || undefined,
    });
  if (!input.success) return { error: input.error.issues[0]?.message };
  const { orderNumber: number, reason, orderToken, publicPage } = input.data;
  const back = publicPage ? routes.trackOrder(number, orderToken) : routes.order(number);
  try {
    await cancelOrder(number, reason, orderToken);
  } catch (error) {
    return { error: failed(error, back, "We couldn't cancel this order.") };
  }
  revalidatePath(back);
  redirect(back);
}

/* Returns */

const MAX_PHOTOS = 3;
/** Keep in step with serverActions.bodySizeLimit in next.config.ts. */
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

const returnSchema = z.object({
  orderNumber,
  items: z.array(z.object({ orderLineId: z.string().min(1), quantity: z.number().int().min(1).max(10) })).min(1, "Choose at least one item"),
  reason: z.enum(["WRONG_SIZE", "DAMAGED", "NOT_AS_DESCRIBED", "OTHER"], "Choose a reason"),
  details: z.string().trim().max(2000).optional(),
  refundMethod: z.enum(["ORIGINAL_CARD", "BANK_TRANSFER", "WALLET"], "Choose how you'd like your refund"),
});

export type ReturnState = ActionResult<{ caseNumber: string }> | null;

export async function requestReturnAction(_prev: ReturnState, formData: FormData): Promise<ReturnState> {
  const items = formData.getAll("orderLineId").map((id) => ({
    orderLineId: String(id),
    quantity: Number(formData.get(`quantity-${id}`)) || 1,
  }));
  const photos = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const parsed = returnSchema.safeParse({
    orderNumber: formData.get("orderNumber"),
    items,
    reason: formData.get("reason"),
    details: formData.get("details") || undefined,
    refundMethod: formData.get("refundMethod"),
  });
  const fieldErrors = parsed.success ? {} : toFieldErrors(parsed.error);
  if (photos.length > MAX_PHOTOS) fieldErrors.photos = `Up to ${MAX_PHOTOS} photos`;
  else if (photos.some((p) => !p.type.startsWith("image/") || p.size > MAX_PHOTO_BYTES)) fieldErrors.photos = "Photos must be images under 4 MB";
  if (!parsed.success || fieldErrors.photos) return { ok: false, error: "Please check the form.", fieldErrors };

  const { orderNumber: number, ...input } = parsed.data;
  try {
    const uploaded = await uploadFiles(photos, "RETURN_EVIDENCE");
    const result = await createReturn(number, { ...input, photoFileIds: uploaded.map((u) => u.fileId).filter(Boolean) });
    revalidatePath(routes.returns());
    return { ok: true, data: { caseNumber: result.caseNumber } };
  } catch (error) {
    return { ok: false, error: failed(error, routes.orderReturn(number), "We couldn't submit your request. Please try again.") };
  }
}

/* Addresses */

const addressSchema = z.object({
  ...checkoutAddressFields,
  label: z.string().trim().max(40).optional(),
  isDefault: z.boolean(),
});

export type AddressState = ActionResult<null> | null;

export async function saveAddressAction(_prev: AddressState, formData: FormData): Promise<AddressState> {
  const values = formValues(formData);
  const parsed = addressSchema.safeParse({
    ...Object.fromEntries(formData),
    phone: phoneFromForm(formData),
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };
  const id = z.string().min(1).max(100).safeParse(formData.get("id"));
  try {
    await saveAddress({ ...parsed.data, countryCode: "PK" }, id.success ? id.data : undefined);
  } catch (error) {
    return { ok: false, error: failed(error, routes.addresses(), "We couldn't save this address."), values };
  }
  revalidatePath(routes.addresses());
  redirect(routes.addresses());
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const id = z.string().min(1).max(100).safeParse(formData.get("id"));
  if (!id.success) return;
  try {
    await deleteAddress(id.data);
  } catch (error) {
    failed(error, routes.addresses(), "");
  }
  revalidatePath(routes.addresses());
}

/** Make an existing address the default (PUT with the whole address, isDefault true). */
export async function setDefaultAddressAction(formData: FormData): Promise<void> {
  const parsed = z
    .object({
      id: z.string().min(1),
      fullName: z.string(),
      phone: z.string(),
      line1: z.string(),
      line2: z.string().optional(),
      regionCode: z.string(),
      cityId: z.string().optional(),
      postalCode: z.string().optional(),
      label: z.string().optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { id, ...address } = parsed.data;
  try {
    await saveAddress({ ...address, countryCode: "PK", isDefault: true }, id);
  } catch (error) {
    failed(error, routes.addresses(), "");
  }
  revalidatePath(routes.addresses());
}

/* Profile */

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name").max(60),
  lastName: z.string().trim().max(60),
  dateOfBirth: z.union([z.literal(""), z.iso.date("Enter a valid date")]),
  gender: z.union([z.literal(""), z.enum(["MALE", "FEMALE", "OTHER"])]),
});

export type ProfileState = ActionResult<null> | null;

export async function updateProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const values = formValues(formData);
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };

  const photo = formData.get("photo");
  const removePhoto = formData.get("removePhoto") === "on";
  if (photo instanceof File && photo.size > 0 && (!photo.type.startsWith("image/") || photo.size > MAX_PHOTO_BYTES)) {
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors: { photo: "Choose an image under 4 MB" }, values };
  }

  try {
    let profileImageKey: string | null | undefined;
    if (photo instanceof File && photo.size > 0) {
      const [uploaded] = await uploadFiles([photo], "PROFILE_IMAGE");
      if (!uploaded?.key) throw new Error("Upload returned no key");
      profileImageKey = uploaded.key;
    }
    else if (removePhoto) profileImageKey = null;
    const { firstName, lastName, dateOfBirth, gender } = parsed.data;
    await updateProfile({
      firstName,
      lastName,
      dateOfBirth: dateOfBirth || null,
      gender: gender || null,
      ...(profileImageKey !== undefined ? { profileImageKey } : {}),
    });
  } catch (error) {
    return { ok: false, error: failed(error, routes.profile(), "We couldn't save your profile."), values };
  }
  revalidatePath(routes.profile());
  return { ok: true, data: null };
}

export type DeletionState = { ok: boolean; message: string } | null;

export async function requestDeletionAction(_prev: DeletionState, formData: FormData): Promise<DeletionState> {
  const reason = z.string().trim().max(500).safeParse(formData.get("reason") ?? "");
  if (!reason.success) return { ok: false, message: "Keep the reason under 500 characters." };
  if (formData.get("confirm") !== "on") return { ok: false, message: "Tick the box to confirm." };
  try {
    await requestAccountDeletion(reason.data);
  } catch (error) {
    return { ok: false, message: failed(error, routes.profile(), "We couldn't send your request.") };
  }
  return { ok: true, message: "Request received. Our team will confirm by email before your account is deleted." };
}
