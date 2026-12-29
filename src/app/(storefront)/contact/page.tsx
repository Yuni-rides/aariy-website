import { seoPages } from "@/config/seo-pages";
import { PageText } from "@/features/pages";
import { ContactForm } from "@/features/support";
import { buildMetadata } from "@/lib/seo";
import { getSiteInfo, getSitePage } from "@/services";

export async function generateMetadata() {
  const page = await getSitePage("contact");
  return buildMetadata({
    ...seoPages.contact,
    title: page?.metaTitle || seoPages.contact.title,
    description: page?.metaDescription || seoPages.contact.description,
  });
}

/** The title and text are edited in the admin panel (Pages), the details in Store info. */
export default async function ContactPage() {
  const [page, { contact }] = await Promise.all([getSitePage("contact"), getSiteInfo()]);
  const details = [
    { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    { label: "Phone", value: contact.phone, href: `tel:${contact.phone?.replace(/[^\d+]/g, "")}` },
    { label: "Address", value: contact.address },
  ].filter((d) => d.value);

  return (
    <div className="container-site grid gap-10 py-12 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <h1 className="font-display text-4xl md:text-5xl">{page?.title ?? "Contact us"}</h1>
        <div className="mt-4 max-w-md">
          <PageText>
            {page?.content ??
              "Questions about an order, a return or a brand? Send us a message and our support team will reply within one business day."}
          </PageText>
        </div>
        <dl className="mt-8 flex flex-col gap-4 text-sm">
          {details.map((d) => (
            <div key={d.label}>
              <dt className="text-muted">{d.label}</dt>
              <dd className="whitespace-pre-line">
                {d.href ? <a href={d.href} className="hover:text-accent">{d.value}</a> : d.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <ContactForm />
    </div>
  );
}
