import Link from "next/link";

/** Previous / next for account lists (orders, returns). */
export function AccountPager({ page, totalPages, href }: { page: number; totalPages: number; href: (page: number) => string }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-between text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" className="rounded-md px-3 py-2 hover:bg-subtle">
          ← Newer
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} rel="next" className="rounded-md px-3 py-2 hover:bg-subtle">
          Older →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
