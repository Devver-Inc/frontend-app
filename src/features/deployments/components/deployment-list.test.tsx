// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"

import { DeploymentCard } from "@/features/deployments/components/deployment-list"
import type { Deployment } from "@/features/deployments/types/deployment.types"

vi.mock("@/lib/env", () => ({
  env: {
    VITE_API_BASE_URL: "https://api.test/api/v1",
    VITE_LOGTO_ENDPOINT: "https://auth.test/",
    VITE_LOGTO_APP_ID: "app",
    VITE_LOGTO_CALLBACK_URI: "https://app.test/callback",
    VITE_LOGTO_SIGN_OUT_URI: "https://app.test/",
  },
}))

const deployment: Deployment = {
  deploymentId: "0f8fad5b-d9cb-469f-a165-70867728950e",
  service: "api",
  branch: "main",
  displayName: null,
  commit: "01e556b788cf8e0fe88ebd1cbc6bf7c4e99e704a",
  status: "ready",
  stage: null,
  error: null,
  url: "https://0f8fad5b-d9cb--api--p.preview.devver.app",
  branchUrl: "https://main--api--p.preview.devver.app",
  replaced: [],
  createdAt: "2026-12-29T22:29:00.000Z",
}

const renderCard = (props: Partial<Deployment> = {}) =>
  render(
    <DeploymentCard
      deployment={{ ...deployment, ...props }}
      isSelected={false}
      panelId="service-api"
      onSelect={() => undefined}
    />
  )

afterEach(cleanup)

it("marks the deployment that the URL of its branch serves", () => {
  renderCard()
  expect(screen.getByText("01e556b")).toBeTruthy()
  expect(screen.getByText("Current")).toBeTruthy()
  cleanup()

  renderCard({ branchUrl: null })
  expect(screen.queryByText("Current")).toBeNull()
})

it("says at which phase a deployment failed", () => {
  renderCard({ status: "failed", stage: "install", url: null })
  expect(screen.getByText(/^Failed at install, /)).toBeTruthy()
})

it("keeps the commits replaced by amends in the card, up to three", () => {
  const replacedAt = (day: number) => `2026-12-2${day}T10:00:00.000Z`
  renderCard({
    replaced: [4, 3, 2, 1].map((day) => ({
      commit: `${day}`.repeat(40),
      replacedAt: replacedAt(day),
    })),
  })
  expect(screen.getByText("4444444").tagName).toBe("S")
  expect(screen.getAllByText("Replaced")).toHaveLength(3)
  expect(screen.getByText("+1 more")).toBeTruthy()
})
