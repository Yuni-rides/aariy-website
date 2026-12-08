import { seoPages } from "@/config/seo-pages";
import {
  CategoryCircles,
  CategoryRail,
  HeroCarousel,
  NewArrivals,
  StoreCard,
  TrendingProducts,
  TrendingStores,
} from "@/features/home";
import { buildMetadata } from "@/lib/seo";
import { getHomePage } from "@/services";

export const metadata = buildMetadata({
  ...seoPages.home,
  absoluteTitle: true,
});

export default async function HomePage() {
  const home = await getHomePage();

  return (
    <div className="flex flex-col gap-14 pb-8 pt-4 md:gap-20">
      <div className="container-site grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <CategoryRail categories={home.categoryTree} />
        <HeroCarousel slides={home.heroSlides} />
      </div>

      {home.trendingStores.length > 0 && (
        <TrendingStores>
          {home.trendingStores.map((showcase) => (
            <li key={showcase.brand.id} className="snap-start">
              <StoreCard showcase={showcase} />
            </li>
          ))}
        </TrendingStores>
      )}

      <CategoryCircles categories={home.categories} />

      <NewArrivals products={home.newArrivals} />

      <TrendingProducts initial={home.trending} options={home.trendingOptions} />
    </div>
  );
}
