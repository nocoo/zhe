/**
 * Batched dashboard initial load for ScopedDB.
 */

import { executeD1Batch } from "../d1-client";
import { rowToLink, rowToLinkTag, rowToTag } from "../mappers";
import type { Link, LinkTag, Tag } from "../schema";

export async function getDashboardData(userId: string): Promise<{
  links: Link[];
  tags: Tag[];
  linkTags: LinkTag[];
}> {
  const [linkRows = [], tagRows = [], linkTagRows = []] = await executeD1Batch<
    Record<string, unknown>
  >([
    {
      sql: "SELECT l.* FROM links l WHERE l.user_id = ? ORDER BY l.created_at DESC",
      params: [userId],
    },
    {
      sql: "SELECT * FROM tags WHERE user_id = ? ORDER BY created_at DESC",
      params: [userId],
    },
    {
      sql: `SELECT lt.* FROM link_tags lt
       JOIN links l ON lt.link_id = l.id
       WHERE l.user_id = ?`,
      params: [userId],
    },
  ]);

  return {
    links: linkRows.map(rowToLink),
    tags: tagRows.map(rowToTag),
    linkTags: linkTagRows.map(rowToLinkTag),
  };
}
