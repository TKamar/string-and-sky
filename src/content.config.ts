import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const lessons = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/lessons' }),
  schema: z.object({
    id: z.string(),
    order: z.number(),
    kind: z.enum(['prep', 'unit']),
    num: z.number(),
    title: z.string(),
    simple: z.string(),
    needs: z.array(z.string()),
    ratio: z.tuple([z.number(), z.number()]),
    minutes: z.number(),
    goalMusic: z.string().optional(),
    goalMind: z.string().optional(),
  }),
});

export const collections = { lessons };
