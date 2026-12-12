import { Suspense } from "react";
import { Badge, Button, ButtonLink, EmptyState, Skeleton } from "@/components/ui";
import { routes } from "@/config/routes";
import { deleteAddressAction, setDefaultAddressAction } from "@/features/account/actions";
import { AddressForm } from "@/features/account/components/address-form";
import { forBuyer } from "@/features/account/lib/require-buyer";
import { buildMetadata } from "@/lib/seo";
import { getAddressRules, listAddresses } from "@/services";

export const metadata = buildMetadata({ title: "Addresses", path: routes.addresses(), noIndex: true });

/** Saved delivery addresses. ?new=1 shows the add form, ?edit=<id> the edit form. */
async function Addresses({ searchParams }: { searchParams: PageProps<"/account/addresses">["searchParams"] }) {
  const { new: adding, edit } = await searchParams;
  const [addresses, countries] = await forBuyer(routes.addresses(), () => Promise.all([listAddresses(), getAddressRules()]));
  const editing = typeof edit === "string" ? addresses.find((a) => a.id === edit) : undefined;

  if (adding || editing) return <AddressForm countries={countries} address={editing} />;

  if (addresses.length === 0) {
    return (
      <EmptyState
        title="No saved addresses"
        description="Save an address to check out faster."
        action={<ButtonLink href={`${routes.addresses()}?new=1`}>Add an address</ButtonLink>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-4 md:grid-cols-2">
        {addresses.map((a) => (
          <li key={a.id} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5 text-sm">
            <div className="flex items-center gap-2">
              <p className="font-medium">{a.label || a.fullName}</p>
              {a.isDefault && <Badge tone="accent">Default</Badge>}
            </div>
            <address className="not-italic leading-relaxed text-muted">
              {a.label && (
                <>
                  {a.fullName}
                  <br />
                </>
              )}
              {[a.line1, a.line2].filter(Boolean).join(", ")}
              <br />
              {[a.cityName, a.regionName ?? a.regionCode, a.postalCode, a.countryCode].filter(Boolean).join(", ")}
              <br />
              {a.phone}
            </address>
            <div className="mt-auto flex flex-wrap gap-4 pt-2">
              <ButtonLink href={`${routes.addresses()}?edit=${a.id}`} variant="link" size="sm">
                Edit
              </ButtonLink>
              {!a.isDefault && (
                <form action={setDefaultAddressAction}>
                  {Object.entries({
                    id: a.id,
                    countryCode: a.countryCode,
                    fullName: a.fullName,
                    phone: a.phone,
                    line1: a.line1,
                    line2: a.line2,
                    regionCode: a.regionCode,
                    cityId: a.cityId,
                    postalCode: a.postalCode,
                    label: a.label,
                  }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
                  <Button type="submit" variant="link" size="sm">
                    Make default
                  </Button>
                </form>
              )}
              <form action={deleteAddressAction}>
                <input type="hidden" name="id" value={a.id} />
                <Button type="submit" variant="link" size="sm" className="text-danger">
                  Delete
                </Button>
              </form>
            </div>
          </li>
        ))}
      </ul>
      <ButtonLink href={`${routes.addresses()}?new=1`} variant="secondary" className="self-start">
        Add an address
      </ButtonLink>
    </div>
  );
}

export default function AddressesPage({ searchParams }: PageProps<"/account/addresses">) {
  return (
    <>
      <h1 className="mb-6 font-display text-4xl">Addresses</h1>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Addresses searchParams={searchParams} />
      </Suspense>
    </>
  );
}
