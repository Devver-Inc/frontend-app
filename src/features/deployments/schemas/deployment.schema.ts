import { z } from "zod"

export const DEPLOYMENT_ACTIONS = ["start", "stop", "restart"] as const

export const deploymentSchema = z.object({
  deploymentId: z.string(),
  commit: z.string(),
  displayName: z.string().nullable(),
  branch: z.string().nullable(),
  service: z.string(),
  // Degraded: it was ready, but its process is gone.
  status: z.enum(["preparing", "ready", "stopped", "failed", "degraded"]),
  // The phase that failed.
  stage: z.string().nullable(),
  // Why it failed.
  error: z.string().nullable(),
  // Null unless ready, and always for a worker.
  url: z.string().nullable(),
  // Set only on the deployment that the URL of its branch serves.
  branchUrl: z.string().nullable(),
  // The commits that amends took offline, latest first.
  replaced: z.array(
    z.object({ commit: z.string(), replacedAt: z.iso.datetime() })
  ),
  createdAt: z.iso.datetime(),
})

export const deploymentListSchema = z.array(deploymentSchema)

export const deploymentLogsSchema = z.string()

// Health and sync statuses are Argo CD's (Healthy, Progressing, Synced,
// OutOfSync…), relayed as plain strings.
export const argoCdStatusSchema = z.object({
  appName: z.string(),
  healthStatus: z.string(),
  syncStatus: z.string(),
  operationPhase: z.string().optional(),
  operationMessage: z.string().optional(),
  timestamp: z.string(),
  podReady: z.boolean(),
  applications: z
    .array(
      z.object({
        appName: z.string(),
        type: z.string(),
        healthStatus: z.string(),
        syncStatus: z.string(),
        operationPhase: z.string().optional(),
        operationMessage: z.string().optional(),
      })
    )
    .default([]),
})
