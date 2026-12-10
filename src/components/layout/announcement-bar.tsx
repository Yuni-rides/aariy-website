import { siteConfig } from "@/config/site";
import { PriceText } from "@/features/locale/components/price-text";

export function AnnouncementBar() {
  return (
    <div className="bg-ink py-2 text-center text-xs tracking-wide text-bg">
      Free delivery on orders over <PriceText value={{ amount: siteConfig.freeShippingThreshold, currency: "PKR" }} /> · Cash on
      delivery available nationwide
    </div>
  );
}
