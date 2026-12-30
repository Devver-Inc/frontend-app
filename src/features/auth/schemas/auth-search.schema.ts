import { z } from "zod"

const BASE = "http://devver.invalid"

// Only same-site paths: `?redirect=https://evil.example` must not survive a
// sign-in. Parsed as the browser does, which reads `/\host` and `/<tab>/host`
// as another site.
const relativePathSchema = z
  .string()
  .startsWith("/")
  .refine((path) => URL.parse(path, BASE)?.origin === BASE)

export const authSearchSchema = z.object({
  redirect: relativePathSchema.optional().catch(undefined),
})
