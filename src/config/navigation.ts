import { routes } from "./routes";

export type NavItem = {
  label: string;
  href: string;
  children?: NavItem[];
};

export type IconNavKey =
  | "home"
  | "categories"
  | "stores"
  | "cart"
  | "help"
  | "orders"
  | "sale";

export const iconNav: { key: IconNavKey; label: string; href: string }[] = [
  { key: "home", label: "Home", href: routes.home() },
  { key: "categories", label: "Collections", href: routes.collection("all") },
  { key: "stores", label: "Stores", href: routes.brands() },
  { key: "cart", label: "Basket", href: routes.cart() },
  { key: "orders", label: "Orders", href: routes.orders() },
  { key: "sale", label: "Sale", href: routes.sales() },
];

/** Phone side menu, under the categories. The bottom bar already has Home, Stores, Basket, Orders and Sale. */
export const mobileMenuNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Help",
    items: [
      { label: "Contact Us", href: routes.contact() },
      { label: "Shipping", href: routes.policy("shipping") },
      { label: "Returns", href: routes.policy("returns") },
      { label: "About Us", href: routes.about() },
    ],
  },
];

export const accountNav: NavItem[] = [
  { label: "Overview", href: routes.account() },
  { label: "My Profile", href: routes.profile() },
  { label: "Orders", href: routes.orders() },
  { label: "Returns", href: routes.returns() },
  { label: "Addresses", href: routes.addresses() },
  { label: "Wishlist", href: routes.wishlist() },
];
