import { commentsTokenSchema } from "@/features/overlay-auth/schemas/comments-token.schema"
import { api } from "@/lib/api/client"

export const createCommentsToken = (organizationId: string, origin: string) =>
  api.post("/comments-token", {
    schema: commentsTokenSchema,
    organizationId,
    body: { origin },
  })
