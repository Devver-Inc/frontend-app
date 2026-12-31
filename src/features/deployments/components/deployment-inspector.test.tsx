// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ComponentProps } from "react"

import { DeploymentInspector } from "@/features/deployments/components/deployment-inspector"
import type { Deployment } from "@/features/deployments/types/deployment.types"

const deployment: Deployment = {
  deploymentId: "0f8fad5b-d9cb-469f-a165-70867728950e",
  service: "web",
  branch: "feat/dark-mode",
  displayName: null,
  commit: "e13d1387788cf8e0fe88ebd1cbc6bf7c4e99e704",
  status: "ready",
  stage: null,
  error: null,
  url: "https://0f8fad5b-d9cb--web--p.preview.devver.app",
  branchUrl: null,
  replaced: [],
  createdAt: "2026-12-30T10:30:00.000Z",
}

const renderInspector = (
  props: Partial<ComponentProps<typeof DeploymentInspector>> = {}
) =>
  render(
    <DeploymentInspector
      deployment={deployment}
      isLogsPending={false}
      isActionPending={false}
      isDeletePending={false}
      onGetLogs={() => undefined}
      onAction={() => undefined}
      onDelete={() => undefined}
      {...props}
    />
  )

const buttons = () =>
  screen.getAllByRole("button").map(({ textContent }) => textContent)

afterEach(cleanup)

describe("DeploymentInspector", () => {
  it("links to the preview and shows the deployment", () => {
    renderInspector()

    const link = screen.getByRole("link")
    expect(link.getAttribute("href")).toBe(deployment.url)
    expect(screen.getByText("e13d138")).toBeTruthy()
  })

  it("prefers the URL of the branch, only while the deployment runs", () => {
    const branchUrl = "https://feat-dark-mode--web--p.preview.devver.app"
    renderInspector({ deployment: { ...deployment, branchUrl } })
    expect(screen.getByRole("link").getAttribute("href")).toBe(branchUrl)
    cleanup()

    renderInspector({
      deployment: { ...deployment, branchUrl, url: null, status: "stopped" },
    })
    expect(screen.queryByRole("link")).toBeNull()
  })

  it.each([
    ["ready", ["Logs", "Restart", "Stop", "Delete"]],
    ["degraded", ["Logs", "Restart", "Stop", "Delete"]],
    ["stopped", ["Logs", "Start", "Delete"]],
    ["failed", ["Delete"]],
    ["preparing", ["Delete"]],
  ] as const)("offers what the API accepts when %s", (status, expected) => {
    renderInspector({ deployment: { ...deployment, status } })
    expect(buttons().filter(Boolean)).toEqual(expected)
  })

  it("shows why a deployment failed, with the output", () => {
    const error = "'npm ci' exited with code 1."
    renderInspector({
      deployment: { ...deployment, status: "failed", url: null, error },
      logs: "npm ERR! missing lockfile",
    })
    expect(screen.getByText(error)).toBeTruthy()
    expect(screen.getByText("npm ERR! missing lockfile")).toBeTruthy()
  })

  it("asks for logs and actions by deployment ID", () => {
    const onGetLogs = vi.fn()
    const onAction = vi.fn()
    renderInspector({ onGetLogs, onAction })

    fireEvent.click(screen.getByRole("button", { name: "Logs" }))
    fireEvent.click(screen.getByRole("button", { name: "Restart" }))

    expect(onGetLogs).toHaveBeenCalledWith(deployment.deploymentId)
    expect(onAction).toHaveBeenCalledWith("restart", deployment.deploymentId)
  })
})
