import type { z } from "zod"
import type {
  DEPLOYMENT_ACTIONS,
  argoCdStatusSchema,
  deploymentSchema,
} from "@/features/deployments/schemas/deployment.schema"

export type Deployment = z.infer<typeof deploymentSchema>

export type DeploymentStatus = Deployment["status"]

export type DeploymentAction = (typeof DEPLOYMENT_ACTIONS)[number]

export type ArgoCdStatus = z.infer<typeof argoCdStatusSchema>

export type ArgoCdApplication = ArgoCdStatus["applications"][number]
