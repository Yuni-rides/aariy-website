import "server-only";
import { redirect } from "next/navigation";
import { routes } from "@/config/routes";
import { isNotFound, isUnauthorized } from "@/lib/api";

/**
 * Runs a buyer-only API call for a page. Not signed in (or the session ended) → sign-in page,
 * then back to `returnTo`; 404 → null so the page can call notFound().
 */
export async function forBuyer<T>(returnTo: string, load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (isUnauthorized(error)) redirect(routes.login(returnTo));
    throw error;
  }
}

export async function forBuyerOrNull<T>(returnTo: string, load: () => Promise<T>): Promise<T | null> {
  try {
    return await forBuyer(returnTo, load);
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}
