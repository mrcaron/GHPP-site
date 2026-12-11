/**
 * News posts — loader + helpers for the home-page News carousel.
 * ---------------------------------------------------------------------------
 * HOW TO AUTHOR A POST
 *   1. Add a markdown file to `src/content/news/` (e.g. `open-house.md`).
 *   2. Fill in the front-matter (see README.md > News):
 *        ---
 *        title: "Open house this Saturday"
 *        tag: "Event"
 *        date: 2026-12-11          # posted date (Central Time)
 *        expires: 2026-12-20       # optional; hidden from 12:00 am that day
 *        ---
 *        Two or three short sentences (it must fit a square card).
 *   3. To take a post down, delete the file or set `draft: true`.
 *
 * Dates are Central Time (America/Chicago). A date without a time means
 * 12:00 am that day. Posts are filtered at build time AND again in the
 * visitor's browser, so expiry works without a redeploy.
 */
import { getCollection, render } from 'astro:content';
import type { NewsItem } from './news-types';
import { isVisible, toChicagoInstant, toDateString } from './news-time';

export { toChicagoInstant, isVisible };

export async function getNews(
  now: number = Date.now(),
): Promise<{ items: NewsItem[]; anyVisibleNow: boolean }> {
  const entries = await getCollection('news', ({ data }) => !data.draft);

  const items: NewsItem[] = [];
  for (const entry of entries) {
    const { data } = entry;
    const startsAt = data.starts != null ? toChicagoInstant(data.starts) : null;
    const expiresAt = data.expires != null ? toChicagoInstant(data.expires) : null;
    if (expiresAt != null && expiresAt <= now) continue;

    const { Content } = await render(entry);
    items.push({
      id: entry.id,
      title: data.title,
      tag: data.tag,
      date: toDateString(data.date),
      startsAt,
      expiresAt,
      priority: data.priority,
      link: data.link
        ? {
            label: data.link.label,
            href: data.link.href,
            external: data.link.external ?? /^https?:\/\//.test(data.link.href),
          }
        : undefined,
      Content,
    });
  }

  items.sort(
    (a, b) =>
      b.priority - a.priority ||
      (a.date < b.date ? 1 : a.date > b.date ? -1 : 0) ||
      a.title.localeCompare(b.title),
  );

  return { items, anyVisibleNow: items.some((i) => isVisible(i, now)) };
}
