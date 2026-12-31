import { useEffect, useRef, useState } from "react"
import { createCommentsToken } from "@/features/overlay-auth/api/create-comments-token"
import { useAuthClient } from "@/features/auth/hooks/use-auth-client"
import type {
  OverlayAuthErrorCode,
  OverlayAuthMessage,
  OverlayAuthSearch,
} from "@/features/overlay-auth/types/overlay-auth.types"
import { isApiError } from "@/lib/api/api-error"
import type { AuthClient } from "@/lib/auth/auth-client"

const OIDC_CALLBACK_PARAMS = [
  "code",
  "state",
  "iss",
  "error",
  "error_description",
]

class OverlayAuthError extends Error {
  readonly code: OverlayAuthErrorCode

  constructor(code: OverlayAuthErrorCode, message: string) {
    super(message)
    this.name = "OverlayAuthError"
    this.code = code
  }
}

const isValidOrigin = (origin: string | undefined): origin is string => {
  if (!origin) return false
  try {
    return new URL(origin).origin === origin
  } catch {
    return false
  }
}

// Back to this page, without the parameters of the Logto callback.
const getReturnUrl = (): string => {
  const url = new URL(window.location.href)
  OIDC_CALLBACK_PARAMS.forEach((param) => url.searchParams.delete(param))
  return url.href
}

const toOverlayAuthError = (error: unknown): OverlayAuthError =>
  error instanceof OverlayAuthError
    ? error
    : new OverlayAuthError(
        "unknown_error",
        error instanceof Error ? error.message : "Connexion impossible."
      )

// Never the user's own token: the page that receives this one runs the client's
// code. The API refuses an origin that is not a preview of the organization.
const getCommentsToken = async (
  auth: AuthClient,
  organizationId: string,
  targetOrigin: string
) => {
  const denied = new OverlayAuthError(
    "organization_access_denied",
    "Votre compte Devver n'est pas membre de l'organisation de ce projet."
  )
  if (!(await auth.getAccessToken({ organizationId }))) throw denied
  try {
    return await createCommentsToken(organizationId, targetOrigin)
  } catch (error) {
    if (isApiError(error, 404)) throw denied
    throw error
  }
}

const postToOverlay = (targetOrigin: string, message: OverlayAuthMessage) =>
  window.opener?.postMessage(message, targetOrigin)

// Popup opened by the overlay of a deployed project: signs in with Logto if
// needed (this page is its own redirect URI), then posts a token for the
// comments of this project back to the overlay and closes itself.
export function useOverlayAuthRelay(search: OverlayAuthSearch): string {
  const auth = useAuthClient()
  const [message, setMessage] = useState("Connexion Devver...")
  const hasStartedRef = useRef(false)
  const { nonce, targetOrigin, organizationId } = search

  useEffect(() => {
    // Once per page load, even when effects run twice (StrictMode).
    if (hasStartedRef.current) return
    hasStartedRef.current = true

    const relay = async () => {
      const url = window.location.href
      if (await auth.isSignInCallback(url)) {
        // Logto then reloads this page with the parameters the overlay gave:
        // they are missing from this URL.
        await auth.handleSignInCallback(url)
        return
      }

      if (!nonce || !organizationId || !isValidOrigin(targetOrigin)) {
        setMessage("Configuration de connexion invalide.")
        return
      }

      if (!(await auth.getUser())) {
        await auth.signIn({
          redirectTo: getReturnUrl(),
          callbackUrl: `${window.location.origin}/overlay-auth`,
          keepTokens: true,
        })
        return
      }

      const { token, expiresAt } = await getCommentsToken(
        auth,
        organizationId,
        targetOrigin
      )
      const profile = await auth.getUserProfile().catch(() => undefined)
      postToOverlay(targetOrigin, {
        type: "devver-overlay-auth",
        nonce,
        accessToken: token,
        expiresAt,
        userName:
          profile?.name ?? profile?.username ?? profile?.email ?? undefined,
        userEmail: profile?.email ?? undefined,
      })
      setMessage("Connexion terminee.")
      window.setTimeout(() => window.close(), 100)
    }

    relay().catch((error: unknown) => {
      // Any site can open this popup: the reason, which tells whether the user
      // is in the organization, is only shown here.
      if (nonce && isValidOrigin(targetOrigin)) {
        postToOverlay(targetOrigin, {
          type: "devver-overlay-auth",
          nonce,
          errorCode: "unknown_error",
          error: "SIGN_IN_FAILED",
        })
      }
      setMessage(toOverlayAuthError(error).message)
    })
  }, [auth, nonce, targetOrigin, organizationId])

  return message
}
