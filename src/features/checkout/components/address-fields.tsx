"use client";

import { useEffect, useState } from "react";
import { Field, Input, PhoneInput, Select } from "@/components/ui";
import type { AddressRules, City } from "@/types";
import { loadCitiesAction } from "../actions";

type AddressFieldsProps = {
  /** Address rules of every country we deliver to (GET /store/locale?country= → address). */
  countries: AddressRules[];
  /** The address's country. Checkout fixes it to "Deliver to"; the account form lets the buyer pick. */
  country: string;
  countryPicker?: boolean;
  errors?: Record<string, string>;
  /** Previously submitted or saved values. */
  values?: Record<string, string>;
};

/**
 * Delivery address built from the country's rules: the state list and its label ("Province",
 * "State"), and the phone's dial code and example. The state's code is sent as regionCode,
 * its id loads the active cities (only where we deliver); the city id is sent as cityId.
 */
export function AddressFields({ countries, country: initialCountry, countryPicker = false, errors = {}, values = {} }: AddressFieldsProps) {
  const [picked, setPicked] = useState(values.countryCode || initialCountry);
  const countryCode = countryPicker ? picked : initialCountry;
  const rules = countries.find((c) => c.country === countryCode) ?? countries[0];
  const [regionCode, setRegionCode] = useState(values.regionCode ?? "");
  const [cityId, setCityId] = useState(values.cityId ?? "");
  const [loaded, setCities] = useState<City[] | null>(null);
  const province = rules?.states.find((p) => p.code === regionCode);
  const stateLabel = rules?.stateLabel ?? "Province";
  const cities = province && !province.id ? [] : loaded;

  useEffect(() => {
    // A state the API has no id for has no city list yet.
    if (!province?.id) return;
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
      {countryPicker ? (
        <div className="sm:col-span-2">
          <Field label="Country" name="countryCode" error={errors.countryCode}>
            <Select
              name="countryCode"
              autoComplete="country"
              value={countryCode}
              onChange={(e) => {
                setPicked(e.target.value);
                setRegionCode("");
                setCities(null);
                setCityId("");
              }}
              required
              error={errors.countryCode}
            >
              {countries
                .filter((c) => c.deliversHere || c.country === countryCode)
                .map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.name}
                  </option>
                ))}
            </Select>
          </Field>
        </div>
      ) : (
        <input type="hidden" name="countryCode" value={countryCode} />
      )}
      <div className="sm:col-span-2">
        <Field label="Full name" name="fullName" error={errors.fullName}>
          <Input name="fullName" autoComplete="name" required defaultValue={values.fullName} error={errors.fullName} />
        </Field>
      </div>
      <Field label="Mobile number" name="phone" error={errors.phone} hint={rules ? `${rules.name} mobile (${rules.phone.dialCode}), for delivery updates` : undefined}>
        {/* Keyed by country so the dial code follows it. */}
        <PhoneInput
          key={countryCode}
          name="phone"
          required
          defaultValue={values.phone}
          defaultCountry={values.countryCode === countryCode && values.phoneCountry ? values.phoneCountry : countryCode}
          placeholder={rules?.phone.example}
          error={errors.phone}
        />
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
      <Field label={stateLabel} name="regionCode" error={errors.regionCode}>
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
          <option value="">Select {stateLabel.toLowerCase()}</option>
          {rules?.states.map((p) => (
            <option key={p.code} value={p.code}>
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
            {!province ? `Choose a ${stateLabel.toLowerCase()} first` : cities === null ? "Loading cities…" : cities.length ? "Select city" : "No delivery cities yet"}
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
