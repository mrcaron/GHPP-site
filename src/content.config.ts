import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { isUtcMidnight, isValidDateString } from './lib/news-time';

/**
 * YAML turns an unquoted `2027-01-06` into a JS Date (UTC midnight), while a
 * quoted value stays a string — accept both. Strings must be YYYY-MM-DD or an
 * ISO datetime (e.g. 2027-01-06T09:30 or 2027-01-06T09:30:00-06:00).
 * Normalization to America/Chicago happens in src/lib/news-time.ts.
 */
const dateField = (field: string) =>
  z.union([z.string(), z.date()]).superRefine((v, ctx) => {
    if (v instanceof Date && !Number.isNaN(v.getTime()) && !isUtcMidnight(v)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `put datetimes in quotes, e.g. ${field}: "2026-12-20T18:30"`,
      });
    } else if (v instanceof Date ? Number.isNaN(v.getTime()) : !isValidDateString(v)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `"${field}" must be YYYY-MM-DD or an ISO datetime like 2027-01-06T09:30 (got ${String(v)})`,
      });
    }
  });

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    tag: z.string(),
    date: dateField('date'),
    starts: dateField('starts').optional(),
    expires: dateField('expires').optional(),
    priority: z.number().default(0),
    link: z
      .object({
        label: z.string(),
        href: z.string(),
        external: z.boolean().optional(),
      })
      .optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { news };
