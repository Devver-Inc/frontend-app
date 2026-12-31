import type { z } from "zod"
import type {
  PROJECT_SIZES,
  createProjectSchema,
  overlayCommentPermissionSchema,
  projectSchema,
  projectSettingsSchema,
  projectSummarySchema,
} from "@/features/projects/schemas/project.schema"
import type { Pagination } from "@/types/pagination.types"

export type ProjectSummary = z.infer<typeof projectSummarySchema>

export type Project = z.infer<typeof projectSchema>

export type OverlayCommentPermission = z.infer<
  typeof overlayCommentPermissionSchema
>

export type ProjectSize = (typeof PROJECT_SIZES)[number]

export type ProjectFilters = Pagination & {
  search?: string
  sortBy?: "name" | "createdAt" | "updatedAt"
  sortDirection?: "ASC" | "DESC"
}

export type CreateProjectValues = z.input<typeof createProjectSchema>

export type ProjectSettingsValues = z.input<typeof projectSettingsSchema>

export type CreateProjectInput = {
  name: string
  description?: string
  size: ProjectSize
  teamMemberIds: string[]
  overlayAccessControl: { commentPermission: OverlayCommentPermission }
}

export type UpdateProjectInput = {
  description?: string
  size?: ProjectSize
  overlayAccessControl?: { commentPermission: OverlayCommentPermission }
}
