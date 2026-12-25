"use server";

import { z } from "zod";
import { getSearchSuggestions } from "@/services";
import type { SearchSuggestions } from "@/types";

const query = z.string().trim().min(2).max(80);

/** Suggestions for the search box (at least 2 characters). Null when the text is too short or the API fails. */
export async function searchSuggestionsAction(text: string): Promise<SearchSuggestions | null> {
  const parsed = query.safeParse(text);
  if (!parsed.success) return null;
  try {
    return await getSearchSuggestions(parsed.data);
  } catch {
    return null;
  }
}
