"use client";

import Image from "@/components/ui/image";
import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";
import { useRowScroll } from "@/hooks/use-row-scroll";
import type { HomeCategory } from "@/types";

export function CategoryCircles({
  categories,
}: {
  categories: HomeCategory[];
}) {
  const { listRef, atStart, atEnd, scroll } = useRowScroll(categories.length);

  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="home-categories" className="container-site">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="home-categories" className="text-2xl font-semibold md:text-3xl">
          Categories
        </h2>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => scroll(-1)}
            disabled={atStart}
            aria-label="Scroll categories left"
            className="flex size-9 items-center justify-center rounded-full bg-surface shadow-pill transition-opacity enabled:hover:bg-subtle disabled:cursor-default disabled:opacity-40"
          >
            <ArrowLeftIcon width={18} height={18} />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            disabled={atEnd}
            aria-label="Scroll categories right"
            className="flex size-9 items-center justify-center rounded-full bg-surface shadow-pill transition-opacity enabled:hover:bg-subtle disabled:cursor-default disabled:opacity-40"
          >
            <ArrowRightIcon width={18} height={18} />
          </button>
        </div>
      </div>

      <ul
        ref={listRef}
        className="-mx-4 grid snap-x snap-mandatory auto-cols-[8rem] grid-flow-col grid-rows-2 gap-x-4 gap-y-6 overflow-x-auto scroll-px-4 px-4 pb-2 md:-mx-6 md:auto-cols-[calc((100%-6rem)/5)] md:gap-x-6 md:scroll-px-6 md:px-6 xl:-mx-10 xl:scroll-px-10 xl:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {categories.map(({ category, href }) => (
          <li key={category.id} className="snap-start">
            <Link
              href={href}
              className="group relative isolate block aspect-square overflow-hidden rounded-full bg-subtle"
            >
              {category.image ? (
                <Image
                  src={category.image}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 15rem, (min-width: 768px) 20vw, 8rem"
                  className="-z-10 object-cover object-top transition-transform duration-700 ease-out-soft group-hover:scale-105"
                />
              ) : category.icon ? (
                // No photo yet: the main category's rail art on its tint.
                <span
                  aria-hidden
                  className="absolute inset-0 -z-10 flex items-center justify-center"
                  style={{ backgroundColor: category.tint ?? "#eeeeef" }}
                >
                  <Image src={category.icon} alt="" width={160} height={160} className="size-1/2 object-contain" />
                </span>
              ) : (
                // No photo from the API (image: null): placeholder.
                <Image
                  src="/images/placeholders/category.svg"
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 15rem, (min-width: 768px) 20vw, 8rem"
                  className="-z-10 object-cover"
                />
              )}
              <span
                aria-hidden
                className="absolute inset-0 -z-10 bg-gradient-to-b from-black/0 from-45% to-black/70"
              />
              <span className="absolute inset-x-2 bottom-[20%] truncate text-center text-xs text-white md:text-sm">
                {category.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
