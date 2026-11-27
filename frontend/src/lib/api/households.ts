import type { ApiClient } from "./client";
import { api } from "./endpoints";
import type { HouseholdOut } from "./types";

/** The household shown by default: the earliest one the user belongs to. */
export async function loadPrimaryHousehold(
  client: ApiClient,
): Promise<{ household: HouseholdOut | null; count: number }> {
  const list = await api.listHouseholds(client);
  if (list.length === 0) return { household: null, count: 0 };
  const first = [...list].sort((a, b) => a.created_at.localeCompare(b.created_at))[0]!;
  return { household: await api.getHousehold(client, first.id), count: list.length };
}
