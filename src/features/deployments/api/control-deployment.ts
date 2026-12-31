import type { DeploymentAction } from "@/features/deployments/types/deployment.types"
import { api } from "@/lib/api/client"

export const controlDeployment = (
  organizationId: string,
  projectId: string,
  deploymentId: string,
  action: DeploymentAction
) =>
  api.post(
    `/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/${action}`,
    { organizationId }
  )
