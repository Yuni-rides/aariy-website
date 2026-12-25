"use client";

import { useActionState } from "react";
import { Button, Field, Textarea } from "@/components/ui";
import { requestDeletionAction, type DeletionState } from "../actions";

/** POST /store/me/deletion-request; the team confirms before anything is deleted. */
export function DeleteAccount() {
  const [state, formAction, pending] = useActionState<DeletionState, FormData>(requestDeletionAction, null);
  if (state?.ok) {
    return (
      <p role="status" className="text-sm text-success">
        {state.message}
      </p>
    );
  }
  return (
    <details className="group">
      <summary className="cursor-pointer text-sm text-danger underline underline-offset-4">Delete my account</summary>
      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <p className="text-sm text-muted">
          Your order history is kept as the law requires; everything else is removed. Open orders must be finished first.
        </p>
        <Field label="Why are you leaving? (optional)" name="reason">
          <Textarea name="reason" maxLength={500} className="min-h-20" />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="confirm" className="accent-accent" /> I understand my account will be deleted
        </label>
        {state && !state.ok && (
          <p role="alert" className="text-sm text-danger">
            {state.message}
          </p>
        )}
        <Button type="submit" variant="secondary" disabled={pending} className="self-start">
          {pending ? "Sending…" : "Request account deletion"}
        </Button>
      </form>
    </details>
  );
}
