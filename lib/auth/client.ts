import { createAuthClient } from 'better-auth/react'

// Uses the current origin, so one Docker image works on any domain.
export const authClient = createAuthClient()
