import { cacheLife } from "next/cache";
import Link from "next/link";
import { getSiteInfo } from "@/services/site.service";
import { Logo } from "./logo";

const linkClass = "hover:text-accent";
const socialNames: Record<string, string> = { tiktok: "TikTok", youtube: "YouTube", linkedin: "LinkedIn" };

function FooterLink({ label, url }: { label: string; url: string }) {
  if (url.startsWith("/")) return <Link href={url} className={linkClass}>{label}</Link>;
  const opensNewTab = /^https?:/i.test(url);
  return (
    <a href={url} className={linkClass} {...(opensNewTab && { target: "_blank", rel: "noopener noreferrer" })}>
      {label}
    </a>
  );
}

/** Everything in it is edited in the admin panel: Settings › Store info and Footer. */
export async function SiteFooter() {
  "use cache";
  cacheLife("minutes");
  const { tagline, contact, social, footer } = await getSiteInfo();

  return (
    <footer className="mt-24 border-t border-line bg-surface pb-16 md:pb-0">
      <div className="container-site grid gap-10 py-14 md:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div className="max-w-xs">
          <Logo className="h-14" />
          <p className="mt-3 whitespace-pre-line text-sm text-muted">{footer.text ?? tagline}</p>
          <ul className="mt-6 flex flex-col gap-1.5 text-sm">
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className={linkClass}>{contact.email}</a>
              </li>
            )}
            {contact.phone && (
              <li>
                <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className={linkClass}>{contact.phone}</a>
              </li>
            )}
            {contact.address && <li className="whitespace-pre-line text-muted">{contact.address}</li>}
          </ul>
        </div>
        {footer.groups.map((group, i) => (
          <nav key={i} aria-label={group.title}>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              {group.title}
            </p>
            <ul className="flex flex-col gap-2.5 text-sm">
              {group.links.map((link, at) => (
                <li key={at}>
                  <FooterLink {...link} />
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container-site flex flex-col gap-2 py-6 text-xs text-muted md:flex-row md:justify-between">
          <p>
            © {new Date().getFullYear()} {footer.copyright}
          </p>
          <ul className="flex flex-wrap gap-4">
            {Object.entries(social).map(([name, href]) => (
              <li key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="capitalize hover:text-ink"
                >
                  {socialNames[name] ?? name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
