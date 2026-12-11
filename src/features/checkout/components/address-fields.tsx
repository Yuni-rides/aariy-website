"use client";

import { useEffect, useState } from "react";
import { Field, Input, PhoneInput, Select } from "@/components/ui";
import type { City, Province } from "@/types";
import { loadCitiesAction } from "../actions";

type AddressFieldsProps = {
  provinces: Province[];
  errors?: Record<string, string>;
  /** Previously submitted or saved values. */
  values?: Record<string, string>;
};

/**
 * Delivery address with the API's dropdowns: the province's code is sent as regionCode,
 * and its id loads the active cities (only where we deliver); the city id is sent as cityId.
 */
export function AddressFields({ provinces, errors = {}, values = {} }: AddressFieldsProps) {
  const [regionCode, setRegionCode] = useState(values.regionCode ?? "");
  const [cityId, setCityId] = useState(values.cityId ?? "");
  const [cities, setCities] = useState<City[] | null>(null);
  const province = provinces.find((p) => p.code === regionCode);

  useEffect(() => {
    if (!province) return;
    let live = true;
    loadCitiesAction(province.id).then((list) => {
      if (!live) return;
      setCities(list);
      setCityId((id) => (list.some((c) => c.id === id) ? id : ""));
    });
    return () => {
      live = false;
    };
  }, [province]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="Full name" name="fullName" error={errors.fullName}>
          <Input name="fullName" autoComplete="name" required defaultValue={values.fullName} error={errors.fullName} />
        </Field>
      </div>
      <Field label="Mobile number" name="phone" error={errors.phone} hint="Pakistani mobile, for delivery updates">
        <PhoneInput name="phone" required defaultValue={values.phone} defaultCountry={values.phoneCountry ?? "PK"} error={errors.phone} />
      </Field>
      <Field label="Postal code (optional)" name="postalCode">
        <Input name="postalCode" inputMode="numeric" autoComplete="postal-code" defaultValue={values.postalCode} />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Address" name="line1" error={errors.line1}>
          <Input
            name="line1"
            autoComplete="address-line1"
            placeholder="House, street, area"
            required
            defaultValue={values.line1}
            error={errors.line1}
          />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Apartment, landmark (optional)" name="line2">
          <Input name="line2" autoComplete="address-line2" defaultValue={values.line2} />
        </Field>
      </div>
      <Field label="Province" name="regionCode" error={errors.regionCode}>
        <Select
          name="regionCode"
          autoComplete="address-level1"
          value={regionCode}
          onChange={(e) => {
            setRegionCode(e.target.value);
            setCities(null);
            setCityId("");
          }}
          required
          error={errors.regionCode}
        >
          {/* Not disabled: an empty choice is submitted (so the error reads "Choose a province"), and a form reset lands here, not on the first province. */}
          <option value="">
            Select province
          </option>
          {provinces.map((p) => (
            <option key={p.id} value={p.code}>
              {p.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="City" name="cityId" error={errors.cityId}>
        <Select
          name="cityId"
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          disabled={!province || cities === null}
          required
          error={errors.cityId}
        >
          <option value="">
            {!province ? "Choose a province first" : cities === null ? "Loading cities…" : cities.length ? "Select city" : "No delivery cities yet"}
          </option>
          {cities?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
