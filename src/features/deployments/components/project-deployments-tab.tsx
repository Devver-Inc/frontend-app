import { EmptyState } from "@/components/common/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { DeploymentList } from "@/features/deployments/components/deployment-list"
import { MachineComponents } from "@/features/deployments/components/machine-components"
import { useProjectDeployments } from "@/features/deployments/hooks/use-project-deployments"
import type { ArgoCdApplication } from "@/features/deployments/types/deployment.types"

function DeploymentsContent({ projectId }: { projectId: string }) {
  const deployments = useProjectDeployments(projectId)

  if (deployments.isPending) {
    return (
      <div role="status" aria-label="Loading deployments" className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    )
  }

  if (!deployments.data) {
    return (
      <EmptyState
        title="The deployments didn't load"
        description="Check your connection, then try again."
        action={
          <Button onClick={() => void deployments.refetch()}>Try again</Button>
        }
      />
    )
  }

  if (deployments.data.length === 0) {
    return (
      <EmptyState
        title="No deployments yet"
        description="Deploy a branch with the Devver CLI and it shows up here."
      />
    )
  }

  return <DeploymentList projectId={projectId} deployments={deployments.data} />
}

type ProjectDeploymentsTabProps = {
  projectId: string
  applications: ArgoCdApplication[]
}

export function ProjectDeploymentsTab({
  projectId,
  applications,
}: ProjectDeploymentsTabProps) {
  return (
    <div className="space-y-10">
      <DeploymentsContent projectId={projectId} />
      <MachineComponents applications={applications} />
    </div>
  )
}
