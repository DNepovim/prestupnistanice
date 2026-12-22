import { defineCollection, reference } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const author = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/authors' }),
  schema: ({ image }) =>
    z.object({
      slug: z.string(),
      name: z.string().optional(),
      firstname: z.string(),
      firstnameSecond: z.string().optional(),
      surname: z.string(),
      surnameSecond: z.string().optional(),
      firstnameSeventh: z.string().optional(),
      surnameSeventh: z.string().optional(),
      birthDate: z.date().optional(),
      deathDate: z.date().optional(),
      gender: z.enum(['male', 'female']),
      image: image().optional(),
      claim: z.string().optional(),
      showOnAboutPage: z.boolean().optional(),
      aboutRole: z.string().optional(),
      email: z.email().optional(),
      sameAs: z.array(z.url()).optional(),
    }),
})

const book = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/books' }),
  schema: ({ image }) =>
    z
      .object({
        slug: z.string(),
        title: z.string(),
        originalName: z.string().optional(),
        date: z.number(),
        releaseNote: z.string().optional(),
        order: z.number(),
        carouselOrder: z
          .number()
          .int()
          .positive()
          .optional()
          .describe(
            'Pořadí slidu v carouselu na homepage, menší = dříve; knihy bez hodnoty následují za nimi podle order sestupně.',
          ),
        pagesCount: z.number().optional(),
        width: z.number().optional(),
        height: z.number().optional(),
        paper: z.string().optional(),
        font: z.string().optional(),
        isbn: z.string().optional(),
        kosmasUrl: z.url().optional(),
        databazeknihUrl: z.url().optional(),
        price: z.number().positive().optional(),
        cover: image().optional(),
        coverImage: image().optional(),
        coverTop: image().optional(),
        slideDetail: image().optional(),
        samplePages: z.array(z.string()).optional(),
        sampleStartsWithSpread: z.boolean().optional(),
        authors: z.array(
          z.object({
            author: z.string(),
            slug: reference('author'),
            isMain: z.boolean().optional(),
            col: z.string().optional(),
            role: z.array(
              z.enum([
                'author',
                'translate',
                'editor',
                'supereditor',
                'illustration',
                'cover',
                'typesetting',
                'reviewer',
                'corrector',
                'consultation',
              ]),
            ),
          }),
        ),
        category: z.enum(['forKids', 'philosophy', 'novel', 'poetry']),
        isUpcoming: z.boolean().optional(),
        isJustReleased: z
          .boolean()
          .optional()
          .describe(
            'Právě vydaná kniha: v carouselu na homepage dostane výrazný slide „Právě vyšlo“; po čase příznak smazat.',
          ),
        claim: z.string().optional(),
        color: z.string().optional(),
        bgColor: z.string().optional(),
        fundingGoal: z.number().positive().optional(),
        fundingRaised: z.number().nonnegative().default(0),
        fundingDeadline: z.date().optional(),
        fundingUse: z.array(z.string()).optional(),
      })
      .transform((data, ctx) => {
        const photo = data.cover ?? data.coverImage
        if (!photo) {
          ctx.addIssue({
            code: 'custom',
            message: 'Kniha potřebuje obálku nebo fotku knihy',
          })
          return z.NEVER
        }
        return { ...data, cover: photo }
      }),
})

const reviewSource = z.enum(['kosmas', 'databazeknih', 'press', 'web'])

const reviewBase = {
  book: z.string(),
  date: z.date().optional(),
}

const textReview = z.object({
  ...reviewBase,
  type: z.literal('text'),
  source: reviewSource.optional(),
  url: z.url().optional(),
  reviewer: z.string(),
  reviewerAuthor: reference('author').optional(),
  rating: z.number().min(1).max(5).optional(),
  permission: z.enum(['consent', 'quote', 'own']),
})

const linkReview = z.object({
  ...reviewBase,
  type: z.literal('link'),
  source: reviewSource,
  url: z.url(),
  title: z.string().optional(),
  description: z.string().optional(),
  siteName: z.string().optional(),
  issue: z.string().optional(),
  reviewer: z.string().optional(),
  rating: z.number().min(1).max(5).multipleOf(0.5).optional(),
  excerpt: z.string().max(160).optional(),
})

const review = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/reviews' }),
  schema: ({ image }) =>
    z.preprocess(
      (data) =>
        typeof data === 'object' && data !== null && !('type' in data)
          ? { ...data, type: 'text' }
          : data,
      z.discriminatedUnion('type', [
        textReview,
        linkReview,
        z.object({
          ...reviewBase,
          type: z.literal('pdf'),
          source: reviewSource,
          url: z.url(),
          siteName: z.string(),
          issue: z.string().optional(),
          title: z.string(),
          reviewer: z.string(),
          quote: z.string(),
          pdf: z.string().startsWith('/'),
          pdfView: z.string().startsWith('#').optional(),
          preview: image(),
        }),
      ]),
    ),
})

const event = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: ({ image }) =>
    z.object({
      slug: z.string(),
      title: z.string(),
      date: z.date(),
      time: z.string().optional(),
      place: z.string(),
      book: reference('book').optional(),
      authors: z.array(reference('author')).optional(),
      images: z.array(image()).optional(),
      facebookUrl: z.url().optional(),
      description: z.string().optional(),
    }),
})

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: ({ image }) =>
    z.object({
      slug: z.string(),
      title: z.string(),
      date: z.date(),
      image: image().optional(),
      imageAlt: z.string().optional(),
      book: reference('book').optional(),
      authors: z.array(reference('author')).optional(),
    }),
})

const page = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    description: z.string().optional(),
    content: z.string().optional(),
    validFrom: z.coerce.date().optional(),
  }),
})
export const collections = { book, author, event, news, page, review }
