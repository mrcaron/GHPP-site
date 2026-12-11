/**
 * Shared shape of a news post once it has been loaded from
 * src/content/news/*.md and normalized by src/lib/news.ts.
 * The UI components (NewsCard / NewsCarousel) only depend on this type.
 */
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

export interface NewsItem {
  /** Collection entry id (file name without extension), e.g. "heater-down". */
  id: string;
  title: string;
  /** Short label shown in the pill, e.g. "Heads up", "Advent". */
  tag: string;
  /** Posted date as YYYY-MM-DD (Central Time calendar date). */
  date: string;
  /** Epoch ms when the post becomes visible, or null = visible immediately. */
  startsAt: number | null;
  /** Epoch ms when the post stops being visible, or null = never expires. */
  expiresAt: number | null;
  /** Higher shows first. Default 0. */
  priority: number;
  /** Optional call-to-action button. */
  link?: { label: string; href: string; external: boolean };
  /** Rendered markdown body: use as <item.Content />. */
  Content: AstroComponentFactory;
}
