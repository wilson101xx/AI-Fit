"use server";

import { revalidatePath } from "next/cache";
import { runSyncJob } from "../integrations/sync";
import type { ProviderId } from "../integrations/types";

export async function runProviderSync(provider: ProviderId) {
  const result = await runSyncJob(provider);
  revalidatePath("/connections");
  revalidatePath("/");
  return result;
}
