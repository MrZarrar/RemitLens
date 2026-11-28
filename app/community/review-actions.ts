"use server";

import { revalidatePath } from "next/cache";

export async function revalidateCommunityReviews() {
  // The board is public. Invalidate only its fixed path and accept no review data here.
  revalidatePath("/community");
}
