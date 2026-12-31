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
import { Button } from "@/components/ui/button"
import type {
  Deployment,
  DeploymentAction,
} from "@/features/deployments/types/deployment.types"
import { getDeploymentName } from "@/features/deployments/utils/deployment-status"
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
  const { deploymentId, branch, commit, status, error, replaced, createdAt } =
    deployment
  const name = getDeploymentName(deployment)
  // The URL of the branch follows its next deployments: better to share.
  const previewUrl = deployment.url && (deployment.branchUrl ?? deployment.url)
  // The API controls a deployment once it has been ready.
  const wasReady = status !== "preparing" && status !== "failed"

  return (
    <div className="p-4">
      {previewUrl && (
        <a
          href={previewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-4 flex max-w-full items-center gap-1.5 font-medium text-primary hover:underline"
        >
          <span className="truncate">{new URL(previewUrl).host}</span>
          <ExternalLink className="size-3.5 shrink-0" aria-hidden />
        </a>
      )}

      {error && (
        <p className="mb-4 font-medium break-words text-destructive">{error}</p>
      )}
      {status === "failed" && logs?.trim() && <Logs text={logs} />}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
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
        {replaced.length > 0 && (
          <div className="col-span-full">
            <dt className="mb-0.5 text-xs text-muted-foreground">
              Replaced by amends
            </dt>
            <dd className="font-mono text-[.8125rem] text-muted-foreground">
              {replaced
                .map(({ commit: old }) => old.slice(0, 7))
                .reverse()
                .join(", ")}
            </dd>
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

      {wasReady && logs !== undefined && (
        <div className="mt-4">
          {logs.trim() === "" ? (
            <p className="text-sm text-muted-foreground">
              No logs for this deployment yet.
            </p>
          ) : (
            <Logs text={logs} />
          )}
        </div>
      )}
    </div>
  )
}

function Logs({ text }: { text: string }) {
  return (
    <pre className="mb-4 max-h-80 overflow-auto rounded-lg bg-terminal p-3 font-mono text-xs leading-relaxed text-terminal-foreground">
      {text}
    </pre>
  )
}
