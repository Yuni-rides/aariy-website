"use client";

import Image from "@/components/ui/image";
import { useActionState } from "react";
import { Button, Field, Input, Select } from "@/components/ui";
import type { Profile } from "@/types";
import { updateProfileAction, type ProfileState } from "../actions";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(updateProfileAction, null);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const v = state && !state.ok ? (state.values ?? {}) : {};
  const initials = `${profile.firstName[0] ?? ""}${profile.lastName[0] ?? ""}`.toUpperCase() || profile.email[0]?.toUpperCase();

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-sm text-success">
          Profile saved.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink font-display text-xl text-bg">
          {profile.imageUrl ? <Image src={profile.imageUrl} alt="" fill sizes="64px" className="object-cover" /> : initials}
        </span>
        <div className="flex flex-col gap-2 text-sm">
          <label htmlFor="photo" className="font-medium">
            Profile photo
          </label>
          <input
            id="photo"
            name="photo"
            type="file"
            accept="image/*"
            className="text-sm file:mr-3 file:rounded-md file:border file:border-line file:bg-subtle file:px-3 file:py-1.5 file:text-sm"
          />
          {errors.photo && <p className="text-xs text-danger">{errors.photo}</p>}
          {profile.imageUrl && (
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" name="removePhoto" className="accent-accent" /> Remove photo
            </label>
          )}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" name="firstName" error={errors.firstName}>
          <Input name="firstName" autoComplete="given-name" defaultValue={v.firstName ?? profile.firstName} error={errors.firstName} />
        </Field>
        <Field label="Last name" name="lastName" error={errors.lastName}>
          <Input name="lastName" autoComplete="family-name" defaultValue={v.lastName ?? profile.lastName} error={errors.lastName} />
        </Field>
        <Field label="Date of birth (optional)" name="dateOfBirth" error={errors.dateOfBirth}>
          <Input name="dateOfBirth" type="date" autoComplete="bday" defaultValue={v.dateOfBirth ?? profile.dateOfBirth ?? ""} error={errors.dateOfBirth} />
        </Field>
        <Field label="Gender (optional)" name="gender" error={errors.gender}>
          <Select name="gender" defaultValue={v.gender ?? profile.gender ?? ""} error={errors.gender}>
            <option value="">Prefer not to say</option>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
            <option value="OTHER">Other</option>
          </Select>
        </Field>
      </div>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Email</dt>
          <dd className="mt-1">{profile.email}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Phone</dt>
          <dd className="mt-1">{profile.phone ?? <span className="text-muted">Not added</span>}</dd>
        </div>
      </dl>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
