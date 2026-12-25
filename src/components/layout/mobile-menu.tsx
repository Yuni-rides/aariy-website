"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronRightIcon, CloseIcon, MenuIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui";
import { mobileMenuNav, type NavItem } from "@/config/navigation";
import { routes } from "@/config/routes";

/**
 * Burger button and side menu for phones and tablets (below xl the seller button does not fit). It holds what the bottom bar doesn't: categories, help
 * pages and "Become a seller". A native modal <dialog>, so Escape and keyboard focus work by themselves.
 */
export function MobileMenu({ categories }: { categories: NavItem[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    // The phone's back button changes the page behind the menu.
    window.addEventListener("popstate", close);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("popstate", close);
    };
  }, [open]);

  const groups = [{ title: "Shop by category", items: categories }, ...mobileMenuNav].filter((g) => g.items.length > 0);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialogRef.current?.showModal();
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Open menu"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-ink shadow-pill hover:bg-subtle xl:hidden"
      >
        <MenuIcon width={20} height={20} />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        // Only the backdrop is the dialog itself; the panel's content sits in the div.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-0 ml-auto h-dvh max-h-none w-[min(20rem,85vw)] max-w-none translate-x-full overflow-hidden bg-surface text-ink transition-[translate,display,overlay] transition-discrete duration-300 ease-out-soft backdrop:bg-black/45 open:translate-x-0 motion-reduce:transition-none starting:open:translate-x-full"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-18 shrink-0 items-center justify-between border-b border-line pl-5 pr-4">
            <p className="text-lg font-semibold">Menu</p>
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-subtle hover:text-ink"
            >
              <CloseIcon width={20} height={20} />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5">
            {groups.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-muted">{group.title}</p>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={close}
                        className="flex min-h-11 items-center justify-between gap-3 hover:text-accent"
                      >
                        {item.label}
                        <ChevronRightIcon width={16} height={16} className="shrink-0 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <div className="shrink-0 border-t border-line p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <ButtonLink href={routes.sellerRegister()} onClick={close} fullWidth>
              Become a seller
            </ButtonLink>
          </div>
        </div>
      </dialog>
    </>
  );
}
