import { SearchBox } from "./search-box";

/** Search box (with suggestions) + result heading. Reads the query, so it renders inside <Suspense>. */
export async function SearchHeader({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";

  return (
    <header className="container-site flex flex-col gap-6 py-8 md:py-12">
      {/* Keyed by the query so a new search refills the box. */}
      <SearchBox key={query} defaultValue={query} autoFocus={!query} />
      {query && (
        <h1 className="font-display text-3xl md:text-4xl">
          Results for <span className="text-accent">&ldquo;{query}&rdquo;</span>
        </h1>
      )}
    </header>
  );
}
