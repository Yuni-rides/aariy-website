"use client";

import { useEffect, useRef, useState } from "react";

/** Arrow buttons for a sideways scrolling list of equal-width items. `count`: how many items it holds. */
export function useRowScroll(count: number) {
  const listRef = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  // atStart / atEnd: nothing more on that side.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const update = () => {
      setAtStart(el.scrollLeft <= 1);
      setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [count]);

  // Moves by the columns that fully fit, so no item is left cut in half.
  const scroll = (dir: 1 | -1) => {
    const el = listRef.current;
    const first = el?.firstElementChild;
    if (!el || !first) return;
    const style = getComputedStyle(el);
    const gap = parseFloat(style.columnGap) || 0;
    const visible = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const column = first.getBoundingClientRect().width + gap;
    const columns = Math.max(1, Math.floor((visible + gap) / column + 0.01));
    el.scrollBy({ left: dir * columns * column, behavior: "smooth" });
  };

  return { listRef, atStart, atEnd, scroll };
}
