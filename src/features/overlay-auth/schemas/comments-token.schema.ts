import { z } from "zod"

export const commentsTokenSchema = z.object({
  token: z.string(),
  expiresAt: z.number(),
})
