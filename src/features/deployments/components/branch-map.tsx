import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Box } from "lucide-react"
import { useRef, useState } from "react"
import { toast } from "sonner"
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
  getDeploymentName,
} from "@/features/deployments/utils/deployment-status"
import { spring } from "@/lib/motion"
import { formatRelativeDate } from "@/lib/utils/format-date"
import { assignLineColors } from "@/lib/utils/line-color"
import type { LineColor } from "@/lib/utils/line-color"

const ACTION_TOASTS: Record<DeploymentAction, string> = {
  start: "Deployment started.",
  stop: "Deployment stopped.",
  restart: "Deployment restarted.",
}

type StationProps = {
  deployment: Deployment
  isSelected: boolean
  panelId: string
  onSelect: () => void
}

function Station({ deployment, isSelected, panelId, onSelect }: StationProps) {
  const name = getDeploymentName(deployment)
  const { label, tone } = DEPLOYMENT_STATUS[deployment.status]
  return (
    <li className="station" data-state={tone}>
      <button
        type="button"
        className="station-stop cursor-pointer"
        aria-expanded={isSelected}
        aria-controls={panelId}
        onClick={onSelect}
      >
        <span className="station-dot" />
        <span className="min-w-0">
          <span
            className="block truncate font-mono text-[.8125rem] leading-5 font-medium"
            title={name}
          >
            {name}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {label}, {formatRelativeDate(deployment.createdAt)}
          </span>
        </span>
      </button>
    </li>
  )
}

type LaneProps = {
  projectId: string
  service: string
  line: LineColor | undefined
  deployments: Deployment[]
}

function Lane({ projectId, service, line, deployments }: LaneProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [logs, setLogs] = useState<{
    deploymentId: string
    text: string
  } | null>(null)
  const deploymentLogs = useDeploymentLogs(projectId)
  const controlDeployment = useControlDeployment(projectId)
  const deleteDeployment = useDeleteDeployment(projectId)
  const panelId = `lane-${service}`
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
      <div className="flex items-center gap-2 px-4 py-3">
        <Box
          className="size-3.5 shrink-0 text-line"
          strokeWidth={2}
          aria-hidden
        />
        <h3 className="min-w-0 flex-1 truncate font-medium">{service}</h3>
      </div>

      <div className="px-4 pb-3">
        <ol className="stations" data-layout="map">
          {deployments.map((deployment) => (
            <Station
              key={deployment.deploymentId}
              deployment={deployment}
              isSelected={deployment.deploymentId === selectedId}
              panelId={panelId}
              onSelect={() =>
                setSelectedId((current) =>
                  current === deployment.deploymentId
                    ? null
                    : deployment.deploymentId
                )
              }
            />
          ))}
        </ol>
      </div>

      <div id={panelId}>
        <AnimatePresence initial={false}>
          {selected && (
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
              className="scroll-mb-4 overflow-hidden rounded-b-xl"
            >
              <div className="border-t">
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
    </section>
  )
}

type BranchMapProps = {
  projectId: string
  deployments: Deployment[]
}

// Services are lines and their deployments the stations, latest first.
export function BranchMap({ projectId, deployments }: BranchMapProps) {
  const services = [
    ...new Set(deployments.map(({ service }) => service)),
  ].sort()
  const lines = assignLineColors(services)

  return (
    <div className="space-y-4">
      {services.map((service) => (
        <Lane
          key={service}
          projectId={projectId}
          service={service}
          line={lines.get(service)}
          deployments={deployments
            .filter((deployment) => deployment.service === service)
            .reverse()}
        />
      ))}
    </div>
  )
}
