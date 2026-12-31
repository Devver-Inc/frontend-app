import { describe, expect, it } from "vitest"
import type { Deployment } from "@/features/deployments/types/deployment.types"
import {
  getApplicationHealth,
  groupByBranch,
} from "@/features/deployments/utils/deployment-status"

const application = (healthStatus: string, syncStatus: string) => ({
  appName: "storefront",
  type: "application",
  healthStatus,
  syncStatus,
})

describe("getApplicationHealth", () => {
  it.each([
    ["Healthy", "Synced", "Running", "live"],
    ["Healthy", "OutOfSync", "Out of sync", "busy"],
    ["Progressing", "Synced", "Starting", "busy"],
    ["Degraded", "Synced", "Failing", "danger"],
    ["Missing", "OutOfSync", "Missing", "danger"],
    ["Unknown", "Unknown", "Unknown state", "idle"],
  ])("reads %s and %s as %s", (healthStatus, syncStatus, label, tone) => {
    expect(getApplicationHealth(application(healthStatus, syncStatus))).toEqual(
      { label, tone }
    )
  })
})

it("groups by branch, with an amended deployment back to the front", () => {
  const deployment = (
    deploymentId: string,
    branch: string,
    createdAt: string,
    replacedAt?: string
  ) =>
    ({
      deploymentId,
      branch,
      createdAt,
      replaced: replacedAt ? [{ commit: "a", replacedAt }] : [],
    }) as unknown as Deployment

  const groups = groupByBranch([
    deployment("old", "main", "2026-12-01T00:00:00Z", "2026-12-09T00:00:00Z"),
    deployment("login", "feat/login", "2026-12-02T00:00:00Z"),
    deployment("new", "main", "2026-12-03T00:00:00Z"),
  ])

  expect(
    groups.map(({ branch, items }) => [
      branch,
      items.map(({ deploymentId }) => deploymentId),
    ])
  ).toEqual([
    ["main", ["old", "new"]],
    ["feat/login", ["login"]],
  ])
})
