import { useMutation, useQueryClient } from "@tanstack/react-query"
import { controlDeployment } from "@/features/deployments/api/control-deployment"
import { deploymentKeys } from "@/features/deployments/api/deployment.keys"
import type { DeploymentAction } from "@/features/deployments/types/deployment.types"
import {
  requireOrganizationId,
  useCurrentOrganizationId,
} from "@/features/organizations/hooks/use-current-organization-id"

type ControlDeploymentInput = {
  action: DeploymentAction
  deploymentId: string
}

export const useControlDeployment = (projectId: string) => {
  const queryClient = useQueryClient()
  const organizationId = useCurrentOrganizationId()

  return useMutation({
    mutationFn: ({ action, deploymentId }: ControlDeploymentInput) =>
      controlDeployment(
        requireOrganizationId(organizationId),
        projectId,
        deploymentId,
        action
      ),
    meta: { errorMessage: "Failed to control the deployment." },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: deploymentKeys.list(organizationId, projectId),
      }),
  })
}
