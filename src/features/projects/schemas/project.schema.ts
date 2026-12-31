import { z } from "zod"
import { userSchema } from "@/features/users/schemas/user.schema"
import { paginatedSchema } from "@/lib/utils/pagination"

export const OVERLAY_COMMENT_PERMISSIONS = [
  "team_only",
  "email_required",
] as const
export const PROJECT_SIZES = ["s", "m", "l"] as const

export const overlayCommentPermissionSchema = z.enum(
  OVERLAY_COMMENT_PERMISSIONS
)

export const projectSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  createdAt: z.iso.datetime(),
})

export const projectListSchema = paginatedSchema(projectSummarySchema)

const projectSizeSchema = z.enum(PROJECT_SIZES)

export const projectSchema = projectSummarySchema.extend({
  organizationId: z.string(),
  createdBy: userSchema.nullable(),
  size: projectSizeSchema,
  teamMembers: z.array(userSchema),
  overlayAccessControl: z.object({
    commentPermission: overlayCommentPermissionSchema,
  }),
  updatedAt: z.iso.datetime(),
})

const projectDescriptionSchema = z
  .string()
  .trim()
  .max(256, "Description must be 256 characters or fewer.")

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Project name is required.")
    .max(128, "Project name must be 128 characters or fewer."),
  description: projectDescriptionSchema,
  size: projectSizeSchema,
  teamMemberIds: z.array(z.string()),
  commentPermission: overlayCommentPermissionSchema,
})

export const projectSettingsSchema = z.object({
  description: projectDescriptionSchema,
  size: projectSizeSchema,
  commentPermission: overlayCommentPermissionSchema,
})
