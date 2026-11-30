"use server";

import { cacheTag, updateTag } from "next/cache";

const tagFor = (slug: string) => `dealer:${slug}:host-check`;

// temporary for subtask 0.8: a cached value tagged with the dealer
export async function getCachedStamp(slug: string): Promise<string> {
  "use cache";
  cacheTag(tagFor(slug));
  return new Date().toISOString();
}

// temporary for subtask 0.8: refreshes that dealer's cached value
export async function refreshStamp(slug: string): Promise<void> {
  updateTag(tagFor(slug));
}
