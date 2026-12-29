import Link from "next/link";
import Markdown, { type Components } from "react-markdown";

const linkClass = "text-ink underline hover:text-accent";

const components: Components = {
  // The page title is the only h1.
  h1: ({ children }) => <h2 className="mb-3 mt-10 text-lg font-medium first:mt-0">{children}</h2>,
  h2: ({ children }) => <h2 className="mb-3 mt-10 text-lg font-medium first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-6 font-medium">{children}</h3>,
  p: ({ children }) => <p className="mb-3 leading-relaxed text-muted">{children}</p>,
  ul: ({ children }) => (
    <ul className="mb-3 flex list-disc flex-col gap-2 pl-5 leading-relaxed text-muted marker:text-accent">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-3 flex list-decimal flex-col gap-2 pl-5 leading-relaxed text-muted marker:text-accent">{children}</ol>
  ),
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href} className={linkClass}>{children}</Link>
    ) : (
      <a href={href} className={linkClass} rel="noopener noreferrer">{children}</a>
    ),
  // Staff paste any image address, so the size is unknown and next/image cannot be used.
  // eslint-disable-next-line @next/next/no-img-element
  img: ({ src, alt }) => <img src={src} alt={alt ?? ""} loading="lazy" className="my-4 h-auto max-w-full rounded-card" />,
};

/** Page text written in the admin panel (Markdown). HTML in it is shown as text, never run. */
export function PageText({ children }: { children: string }) {
  return <Markdown components={components}>{children}</Markdown>;
}
