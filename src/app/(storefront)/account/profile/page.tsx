import { Suspense } from "react";
import { Button, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { DeleteAccount } from "@/features/account/components/delete-account";
import { ProfileForm } from "@/features/account/components/profile-form";
import { forBuyer } from "@/features/account/lib/require-buyer";
import { signOutAction } from "@/features/auth";
import { getProfile } from "@/services";

async function Profile() {
  const profile = await forBuyer(routes.profile(), () => getProfile());
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl">Profile</h1>
        <form action={signOutAction}>
          <Button type="submit" variant="secondary">
            Sign out
          </Button>
        </form>
      </header>
      <section className="rounded-card border border-line bg-surface p-6">
        <h2 className="mb-5 text-lg font-medium">Personal information</h2>
        <ProfileForm profile={profile} />
        <p className="mt-6 text-xs text-muted">You sign in with a one-time code sent to your email, so there is no password to manage.</p>
      </section>
      <section className="rounded-card border border-line bg-surface p-6">
        <h2 className="mb-3 text-lg font-medium">Account</h2>
        <DeleteAccount />
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Profile />
    </Suspense>
  );
}
