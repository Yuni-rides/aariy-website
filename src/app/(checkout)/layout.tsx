import { SiteHeader } from "@/components/layout";

/** Same header as the rest of the store, so the basket badge and location / currency stay in view. */
export default function CheckoutLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1 bg-subtle/40">
        {children}
      </main>
    </>
  );
}
