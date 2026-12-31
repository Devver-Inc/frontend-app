import type { StatusTone } from "@/components/common/status"
import type {
  ArgoCdApplication,
  ArgoCdStatus,
  Deployment,
  DeploymentStatus,
} from "@/features/deployments/types/deployment.types"

type ProjectHealth = {
  label: string
  description: string
  tone: StatusTone
}

export const getProjectHealth = (
  status: ArgoCdStatus | null
): ProjectHealth => {
  if (!status) {
    return {
      label: "Connecting",
      description: "Waiting for the first status from the machine.",
      tone: "idle",
    }
  }

  const { healthStatus, syncStatus, podReady } = status
  if (healthStatus === "Missing" && syncStatus === "OutOfSync") {
    return {
      label: "Machine missing",
      description: "It doesn't match its configuration and isn't running.",
      tone: "danger",
    }
  }
  if (healthStatus === "Progressing" && syncStatus === "Synced") {
    return {
      label: "Starting",
      description: "The machine is starting.",
      tone: "busy",
    }
  }
  if (healthStatus === "Healthy" && syncStatus === "Synced") {
    return podReady
      ? {
          label: "Running",
          description: "Ready to deploy.",
          tone: "live",
        }
      : {
          label: "Warming up",
          description: "You can deploy as soon as the machine is ready.",
          tone: "busy",
        }
  }
  if (healthStatus === "Degraded") {
    return {
      label: "Failing",
      description: "A part of the project isn't running.",
      tone: "danger",
    }
  }
  return {
    label: "Unknown state",
    description: `Health is ${healthStatus}, sync is ${syncStatus}.`,
    tone: "idle",
  }
}

export const getApplicationHealth = ({
  healthStatus,
  syncStatus,
}: ArgoCdApplication): Pick<ProjectHealth, "label" | "tone"> => {
  if (healthStatus === "Missing") return { label: "Missing", tone: "danger" }
  if (healthStatus === "Degraded") return { label: "Failing", tone: "danger" }
  if (healthStatus === "Progressing") {
    return { label: "Starting", tone: "busy" }
  }
  if (healthStatus === "Healthy" && syncStatus === "Synced") {
    return { label: "Running", tone: "live" }
  }
  if (syncStatus === "OutOfSync") {
    return { label: "Out of sync", tone: "busy" }
  }
  return { label: "Unknown state", tone: "idle" }
}

export const DEPLOYMENT_STATUS: Record<
  DeploymentStatus,
  Pick<ProjectHealth, "label" | "tone">
> = {
  preparing: { label: "Deploying", tone: "busy" },
  ready: { label: "Online", tone: "live" },
  stopped: { label: "Stopped", tone: "idle" },
  failed: { label: "Failed", tone: "danger" },
  degraded: { label: "Offline", tone: "danger" },
}

export const getDeploymentName = ({
  displayName,
  branch,
  commit,
}: Deployment): string => displayName ?? branch ?? commit.slice(0, 7)

// An amend keeps the deployment, so its creation date too.
export const getDeployedAt = ({ replaced, createdAt }: Deployment): string =>
  replaced[0]?.replacedAt ?? createdAt

// The branch that moved last comes first. In a branch, oldest to latest: an
// amended deployment moves to the end.
export const groupByBranch = (deployments: Deployment[]) => {
  const latestFirst = [...deployments].sort((a, b) =>
    getDeployedAt(b).localeCompare(getDeployedAt(a))
  )
  return [...new Set(latestFirst.map(({ branch }) => branch))].map(
    (branch) => ({
      branch,
      items: latestFirst
        .filter((deployment) => deployment.branch === branch)
        .reverse(),
    })
  )
}
