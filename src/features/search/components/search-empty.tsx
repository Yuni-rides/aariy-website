import { ProductGrid } from "@/components/product";
import { listSearchFallbackProducts } from "@/services";

/** Nothing matched: say so, then trending products (GET /store/products?sort=trending&limit=12). */
export async function SearchEmpty({ query }: { query: string }) {
  const trending = await listSearchFallbackProducts(12).catch(() => []);
  return (
    <div className="flex flex-col gap-10">
      <div className="rounded-card border border-line bg-surface p-8 text-center">
        <p className="font-display text-2xl">No results for &ldquo;{query}&rdquo;</p>
        <p className="mt-2 text-sm text-muted">Check the spelling, or try a brand, fabric or category.</p>
      </div>
      {trending.length > 0 && (
        <section>
          <h2 className="mb-6 font-display text-2xl">Trending products</h2>
          <ProductGrid products={trending} />
        </section>
      )}
    </div>
  );
}
