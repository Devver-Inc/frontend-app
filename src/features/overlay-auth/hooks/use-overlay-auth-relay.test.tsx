// @vitest-environment jsdom
import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createCommentsToken } from "@/features/overlay-auth/api/create-comments-token"
import { useOverlayAuthRelay } from "@/features/overlay-auth/hooks/use-overlay-auth-relay"
import { ApiError } from "@/lib/api/api-error"

const auth = {
  isSignInCallback: vi.fn(() => Promise.resolve(false)),
  handleSignInCallback: vi.fn(() => Promise.resolve()),
  getUser: () => Promise.resolve({ id: "ana" }),
  getUserProfile: () => Promise.resolve({ name: "Ana", email: "ana@acme.dev" }),
  getAccessToken: () => Promise.resolve("user-token"),
}

vi.mock("@/features/auth/hooks/use-auth-client", () => ({
  useAuthClient: () => auth,
}))
vi.mock("@/features/overlay-auth/api/create-comments-token", () => ({
  createCommentsToken: vi.fn(),
}))

const postMessage = vi.fn()

describe("useOverlayAuthRelay", () => {
  beforeEach(() => {
    postMessage.mockClear()
    vi.stubGlobal("opener", { postMessage })
    vi.stubGlobal("close", vi.fn())
  })

  it("finishes the sign-in when Logto comes back without the parameters", async () => {
    auth.isSignInCallback.mockResolvedValueOnce(true)
    renderHook(() => useOverlayAuthRelay({}))
    await waitFor(() =>
      expect(auth.handleSignInCallback).toHaveBeenCalledOnce()
    )
  })

  it("posts the comments token, never the user's own", async () => {
    vi.mocked(createCommentsToken).mockResolvedValue({
      token: "comments-token",
      expiresAt: 1,
    })
    const targetOrigin = "https://main--web--p.preview.devver.app"
    renderHook(() =>
      useOverlayAuthRelay({ nonce: "n", organizationId: "org", targetOrigin })
    )
    await waitFor(() => expect(postMessage).toHaveBeenCalledOnce())
    const [message, origin] = postMessage.mock.calls[0]
    expect(origin).toBe(targetOrigin)
    expect(message.accessToken).toBe("comments-token")
    expect(JSON.stringify(message)).not.toContain("user-token")
  })

  it.each([
    ["not a preview", new ApiError(400, "NOT_A_PREVIEW", undefined)],
    ["not a member", new ApiError(404, "ORGANIZATION_NOT_FOUND", undefined)],
  ])("posts the same error whatever the reason: %s", async (_, error) => {
    vi.mocked(createCommentsToken).mockRejectedValue(error)
    renderHook(() =>
      useOverlayAuthRelay({
        nonce: "n",
        organizationId: "org",
        targetOrigin: "https://evil.com",
      })
    )
    await waitFor(() => expect(postMessage).toHaveBeenCalledOnce())
    expect(postMessage.mock.calls[0][0]).toEqual({
      type: "devver-overlay-auth",
      nonce: "n",
      errorCode: "unknown_error",
      error: "SIGN_IN_FAILED",
    })
  })
})
