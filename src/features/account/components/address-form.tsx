"use client";

import { useActionState } from "react";
import { Button, ButtonLink, Field, Input } from "@/components/ui";
import { routes } from "@/config/routes";
import { AddressFields } from "@/features/checkout/components/address-fields";
import { useLocale } from "@/features/locale/store";
import type { AddressRules, SavedAddress } from "@/types";
import { saveAddressAction, type AddressState } from "../actions";

/** Add or edit a saved address (POST / PUT /store/me/addresses). */
export function AddressForm({ countries, address }: { countries: AddressRules[]; address?: SavedAddress }) {
  // A new address starts in the header's "Deliver to" country; the buyer can pick another.
  const { country } = useLocale();
  const [state, formAction, pending] = useActionState<AddressState, FormData>(saveAddressAction, null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const values: Record<string, string> =
    state && !state.ok && state.values
      ? state.values
      : address
        ? {
            countryCode: address.countryCode,
            fullName: address.fullName,
            phone: address.phone,
            line1: address.line1,
            line2: address.line2 ?? "",
            regionCode: address.regionCode,
            cityId: address.cityId ?? "",
            postalCode: address.postalCode ?? "",
            label: address.label ?? "",
          }
        : {};

  return (
    <form action={formAction} className="flex flex-col gap-5 rounded-card border border-line bg-surface p-6" noValidate>
      <h2 className="text-lg font-medium">{address ? "Edit address" : "New address"}</h2>
      {address && <input type="hidden" name="id" value={address.id} />}
      {state && !state.ok && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Field label="Label (optional)" name="label" hint="e.g. Home, Office">
        <Input name="label" maxLength={40} defaultValue={values.label} />
      </Field>
      <AddressFields key={address?.countryCode ?? country} countries={countries} country={address?.countryCode ?? country} countryPicker errors={errors} values={values} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault ?? false} className="accent-accent" />
        Use as my default address
      </label>
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save address"}
        </Button>
        <ButtonLink href={routes.addresses()} variant="link">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
