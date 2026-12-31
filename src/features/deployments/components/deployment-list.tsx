import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Box, ChevronRight, GitBranch } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { StatusDot } from "@/components/common/status"
import { Badge } from "@/components/ui/badge"
import { DeploymentInspector } from "@/features/deployments/components/deployment-inspector"
import { useControlDeployment } from "@/features/deployments/hooks/use-control-deployment"
import { useDeleteDeployment } from "@/features/deployments/hooks/use-delete-deployment"
import { useDeploymentLogs } from "@/features/deployments/hooks/use-deployment-logs"
import type {
  Deployment,
  DeploymentAction,
} from "@/features/deployments/types/deployment.types"
import {
  DEPLOYMENT_STATUS,
  getDeployedAt,
  groupByBranch,
} from "@/features/deployments/utils/deployment-status"
import { spring } from "@/lib/motion"
import { cn } from "@/lib/utils/cn"
import { formatRelativeDate } from "@/lib/utils/format-date"
import { assignLineColors } from "@/lib/utils/line-color"
import type { LineColor } from "@/lib/utils/line-color"

const ACTION_TOASTS: Record<DeploymentAction, string> = {
  start: "Deployment started.",
  stop: "Deployment stopped.",
  restart: "Deployment restarted.",
}

const MAX_REPLACED = 3

type DeploymentCardProps = {
  deployment: Deployment
  isSelected: boolean
  panelId: string
  onSelect: () => void
}

// One card is one deployment, with its own URL. The commits that amends
// replaced stay inside the card of the one that took their place.
export function DeploymentCard({
  deployment,
  isSelected,
  panelId,
  onSelect,
}: DeploymentCardProps) {
  const { displayName, commit, branchUrl, replaced, status, stage } = deployment
  const { label, tone } = DEPLOYMENT_STATUS[status]
  const shown = replaced.slice(0, MAX_REPLACED).reverse()
  const hiddenCount = replaced.length - shown.length

  return (
    <button
      type="button"
      aria-expanded={isSelected}
      aria-controls={panelId}
      onClick={onSelect}
      className={cn(
        "flex cursor-pointer rounded-lg bg-background px-3 py-2.5 text-left ring-1 ring-border transition-shadow outline-none hover:ring-input focus-visible:ring-2 focus-visible:ring-ring",
        isSelected && "ring-2 ring-line hover:ring-line"
      )}
    >
      {hiddenCount > 0 && (
        <span className="self-center pr-3 text-xs text-muted-foreground">
          +{hiddenCount} more
        </span>
      )}
      {shown.map(({ commit: oldCommit, replacedAt }) => (
        <span
          key={replacedAt}
          className="block min-w-24 text-xs text-muted-foreground"
        >
          <span className="flex h-4 items-center">
            <span className="size-2 shrink-0 rounded-full border border-dashed border-muted-foreground" />
            <AmendTrack />
          </span>
          <s className="mt-1.5 block font-mono leading-5">
            {oldCommit.slice(0, 7)}
          </s>
          <span className="block pr-3">Replaced</span>
        </span>
      ))}
      <span className="block min-w-32">
        <span className="flex h-4 items-center">
          <StatusDot tone={tone} className="size-3" />
        </span>
        <span className="mt-1.5 flex items-center gap-1.5">
          <span
            className={cn(
              "max-w-40 truncate font-medium",
              !displayName && "font-mono text-[.8125rem]"
            )}
          >
            {displayName ?? commit.slice(0, 7)}
          </span>
          {branchUrl && <Badge variant="secondary">Current</Badge>}
        </span>
        <span className="block text-xs text-muted-foreground">
          {stage ? `${label} at ${stage}` : label},{" "}
          {formatRelativeDate(getDeployedAt(deployment))}
        </span>
      </span>
    </button>
  )
}

function AmendTrack() {
  return (
    <span aria-hidden className="mx-1 flex flex-1 items-center">
      <span className="flex-1 border-t border-dashed border-muted-foreground" />
      <ChevronRight className="-ml-1.5 size-3" />
    </span>
  )
}

// Outside of the component, so that it runs on mount only.
const scrollToLatest = (list: HTMLOListElement | null) => {
  if (list) list.scrollLeft = list.scrollWidth
}

type ServiceDeploymentsProps = {
  projectId: string
  service: string
  line: LineColor | undefined
  deployments: Deployment[]
}

function ServiceDeployments({
  projectId,
  service,
  line,
  deployments,
}: ServiceDeploymentsProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [logs, setLogs] = useState<{
    deploymentId: string
    text: string
  } | null>(null)
  const deploymentLogs = useDeploymentLogs(projectId)
  const controlDeployment = useControlDeployment(projectId)
  const deleteDeployment = useDeleteDeployment(projectId)

  const panelId = `service-${service}`
  const inspectorRef = useRef<HTMLDivElement>(null)
  const shouldReduceMotion = useReducedMotion()

  // Gone after a delete or a refresh: the inspector closes with it.
  const selected = deployments.find(
    ({ deploymentId }) => deploymentId === selectedId
  )

  const onGetLogs = (deploymentId: string) =>
    deploymentLogs.mutate(deploymentId, {
      onSuccess: (text) => setLogs({ deploymentId, text }),
    })

  const onSelect = ({ deploymentId, status }: Deployment) => {
    const isOpening = deploymentId !== selectedId
    setSelectedId(isOpening ? deploymentId : null)
    if (isOpening && status === "failed") onGetLogs(deploymentId)
  }

  const onAction = (action: DeploymentAction, deploymentId: string) =>
    controlDeployment.mutate(
      { action, deploymentId },
      { onSuccess: () => toast.success(ACTION_TOASTS[action]) }
    )

  const onDelete = (deploymentId: string) =>
    deleteDeployment.mutate(deploymentId, {
      onSuccess: () => toast.success("Deployment deleted."),
    })

  return (
    <section
      data-line={line}
      aria-label={`${service} service`}
      className="rounded-xl bg-card shadow-control ring-1 ring-border"
    >
      <div className="flex items-center gap-2 px-4 pt-3">
        <Box
          className="size-3.5 shrink-0 text-line"
          strokeWidth={2}
          aria-hidden
        />
        <h2 className="min-w-0 truncate font-medium">{service}</h2>
      </div>

      <div className="space-y-4 px-4 pt-3 pb-4">
        {groupByBranch(deployments).map(({ branch, items }) => (
          <div key={branch}>
            <h3 className="mb-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              <GitBranch className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{branch ?? "No branch"}</span>
            </h3>
            {/* The padding keeps the rings of the cards off the clipping edge. */}
            <ol ref={scrollToLatest} className="-mx-1 flex overflow-x-auto p-1">
              {items.map((deployment) => (
                <li
                  key={deployment.deploymentId}
                  className="flex shrink-0 items-center not-first:before:h-0.5 not-first:before:w-6 not-first:before:bg-line"
                >
                  <DeploymentCard
                    deployment={deployment}
                    isSelected={deployment.deploymentId === selectedId}
                    panelId={`${panelId}-${branch}`}
                    onSelect={() => onSelect(deployment)}
                  />
                </li>
              ))}
            </ol>
            <div id={`${panelId}-${branch}`}>
              <AnimatePresence initial={false}>
                {selected?.branch === branch && (
                  <motion.div
                    key="inspector"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={spring}
                    onAnimationComplete={(definition: { height?: string }) => {
                      if (definition.height !== "auto") return
                      inspectorRef.current?.scrollIntoView({
                        block: "nearest",
                        behavior: shouldReduceMotion ? "auto" : "smooth",
                      })
                    }}
                    ref={inspectorRef}
                    className="scroll-mb-4 overflow-hidden"
                  >
                    <div className="mt-2 rounded-lg ring-1 ring-border ring-inset">
                      <DeploymentInspector
                        key={selected.deploymentId}
                        deployment={selected}
                        logs={
                          logs?.deploymentId === selected.deploymentId
                            ? logs.text
                            : undefined
                        }
                        isLogsPending={deploymentLogs.isPending}
                        isActionPending={controlDeployment.isPending}
                        isDeletePending={deleteDeployment.isPending}
                        onGetLogs={onGetLogs}
                        onAction={onAction}
                        onDelete={onDelete}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// Shown once a card holds a replaced commit: they are easy to mistake.
function Legend() {
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
      <span className="flex items-center gap-2">
        <span className="h-4 w-6 rounded-sm bg-background ring-1 ring-border" />
        One deployment, with its own URL
      </span>
      <span className="flex items-center gap-2">
        <span className="size-2 rounded-full border border-dashed border-muted-foreground" />
        Commit replaced by an amend, no longer online
      </span>
    </p>
  )
}

type DeploymentListProps = {
  projectId: string
  deployments: Deployment[]
}

export function DeploymentList({
  projectId,
  deployments,
}: DeploymentListProps) {
  const services = [
    ...new Set(deployments.map(({ service }) => service)),
  ].sort()
  const lines = assignLineColors(services)

  return (
    <div className="space-y-4">
      {services.map((service) => (
        <ServiceDeployments
          key={service}
          projectId={projectId}
          service={service}
          line={lines.get(service)}
          deployments={deployments.filter(
            (deployment) => deployment.service === service
          )}
        />
      ))}
      {deployments.some(({ replaced }) => replaced.length > 0) && <Legend />}
    </div>
  )
}
