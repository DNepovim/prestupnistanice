import { z } from 'astro/zod'

const MAX_EMAIL_LENGTH = 254

export const emailSchema = z.string().trim().max(MAX_EMAIL_LENGTH).pipe(z.email())

export const newsletterRequestSchema = z.object({
  email: z.string().max(MAX_EMAIL_LENGTH * 2),
  website: z.string().max(0),
})
