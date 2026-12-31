export const deploymentKeys = {
  all: ["deployments"] as const,
  list: (organizationId: string | null, projectId: string) =>
    [...deploymentKeys.all, organizationId, projectId, "list"] as const,
}
