import { describe, expect, it } from "vitest"
import { authSearchSchema } from "@/features/auth/schemas/auth-search.schema"

const redirect = (path: string) =>
  authSearchSchema.parse({ redirect: path }).redirect

describe("authSearchSchema", () => {
  it.each(["/", "/projects/1?tab=logs#top", "/a//b"])("keeps %j", (path) => {
    expect(redirect(path)).toBe(path)
  })

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/\n\\evil.com",
    "javascript:alert(1)",
    "projects",
  ])("drops %j", (path) => {
    expect(redirect(path)).toBeUndefined()
  })
})
