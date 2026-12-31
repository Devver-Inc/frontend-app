import {
  ExternalLink,
  FileText,
  Play,
  RotateCw,
  Square,
  Trash2,
} from "lucide-react"
import { ConfirmDialog } from "@/components/common/confirm-dialog"
import { CopyButton } from "@/components/common/copy-button"
import { StatusLabel } from "@/components/common/status"
import { Button } from "@/components/ui/button"
import type {
  Deployment,
  DeploymentAction,
} from "@/features/deployments/types/deployment.types"
import {
  DEPLOYMENT_STATUS,
  getDeploymentName,
} from "@/features/deployments/utils/deployment-status"
import { formatDateTime } from "@/lib/utils/format-date"

type DeploymentInspectorProps = {
  deployment: Deployment
  logs?: string
  isLogsPending: boolean
  isActionPending: boolean
  isDeletePending: boolean
  onGetLogs: (deploymentId: string) => void
  onAction: (action: DeploymentAction, deploymentId: string) => void
  onDelete: (deploymentId: string) => void
}

export function DeploymentInspector({
  deployment,
  logs,
  isLogsPending,
  isActionPending,
  isDeletePending,
  onGetLogs,
  onAction,
  onDelete,
}: DeploymentInspectorProps) {
  const { deploymentId, service, branch, commit, status, stage, createdAt } =
    deployment
  const name = getDeploymentName(deployment)
  const { label, tone } = DEPLOYMENT_STATUS[status]
  // The URL of the branch follows its next deployments: better to share.
  const previewUrl = deployment.url && (deployment.branchUrl ?? deployment.url)
  // The API controls a deployment once it has been ready.
  const wasReady = status !== "preparing" && status !== "failed"

  return (
    <div className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h3 className="font-mono text-[.8125rem] leading-5 font-medium break-words">
            {name}
          </h3>
          <StatusLabel tone={tone} className="mt-0.5 text-xs">
            {label}
          </StatusLabel>
        </div>
        {previewUrl && (
          <Button size="sm" variant="outline" asChild>
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${service} ${name} deployment`}
            >
              <ExternalLink />
              Open preview
            </a>
          </Button>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <div>
          <dt className="mb-0.5 text-xs text-muted-foreground">Commit</dt>
          <dd className="flex h-5 items-center gap-1 font-mono text-[.8125rem] font-medium">
            <span>{commit.slice(0, 7)}</span>
            <CopyButton value={commit} label="Copy commit hash" />
          </dd>
        </div>
        {branch && (
          <div className="min-w-0">
            <dt className="mb-0.5 text-xs text-muted-foreground">Branch</dt>
            <dd className="truncate font-medium" title={branch}>
              {branch}
            </dd>
          </div>
        )}
        <div>
          <dt className="mb-0.5 text-xs text-muted-foreground">Created</dt>
          <dd className="font-medium">{formatDateTime(createdAt)}</dd>
        </div>
        {stage && (
          <div>
            <dt className="mb-0.5 text-xs text-muted-foreground">Failed at</dt>
            <dd className="font-medium">{stage}</dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {wasReady && (
          <Button
            variant="outline"
            size="sm"
            disabled={isLogsPending}
            onClick={() => onGetLogs(deploymentId)}
          >
            <FileText />
            {isLogsPending ? "Loading…" : "Logs"}
          </Button>
        )}
        {status === "stopped" && (
          <Button
            variant="outline"
            size="sm"
            disabled={isActionPending}
            onClick={() => onAction("start", deploymentId)}
          >
            <Play />
            Start
          </Button>
        )}
        {(status === "ready" || status === "degraded") && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={isActionPending}
              onClick={() => onAction("restart", deploymentId)}
            >
              <RotateCw />
              Restart
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isActionPending}
              onClick={() => onAction("stop", deploymentId)}
            >
              <Square />
              Stop
            </Button>
          </>
        )}
        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="sm"
              disabled={isDeletePending}
              className="sm:ml-auto"
            >
              <Trash2 />
              Delete
            </Button>
          }
          title={`Delete ${name}?`}
          description="Its preview stops and the URL goes offline. The code stays in the repository."
          actionLabel="Delete deployment"
          onConfirm={() => onDelete(deploymentId)}
        />
      </div>

      {logs !== undefined && (
        <div className="mt-4">
          {logs.trim() === "" ? (
            <p className="text-sm text-muted-foreground">
              No logs for this deployment yet.
            </p>
          ) : (
            <pre className="max-h-80 overflow-auto rounded-lg bg-terminal p-3 font-mono text-xs leading-relaxed text-terminal-foreground">
              {logs}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}
