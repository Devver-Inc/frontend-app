import { queryOptions, skipToken, useQuery } from "@tanstack/react-query"
import { deploymentKeys } from "@/features/deployments/api/deployment.keys"
import { getProjectDeployments } from "@/features/deployments/api/get-project-deployments"
import { useCurrentOrganizationId } from "@/features/organizations/hooks/use-current-organization-id"

export const projectDeploymentsQueryOptions = (
  organizationId: string | null,
  projectId: string
) =>
  queryOptions({
    queryKey: deploymentKeys.list(organizationId, projectId),
    queryFn: organizationId
      ? ({ signal }) => getProjectDeployments(organizationId, projectId, signal)
      : skipToken,
  })

export const useProjectDeployments = (projectId: string) => {
  const organizationId = useCurrentOrganizationId()
  return useQuery(projectDeploymentsQueryOptions(organizationId, projectId))
}
