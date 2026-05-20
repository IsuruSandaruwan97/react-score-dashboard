'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { PresenceState, AdminRole } from '@/types'

interface UseGlobalPresenceOptions {
  adminId: string
  adminName: string
  adminRole: AdminRole
  currentEventId?: string | null
  currentEventName?: string | null
  onPresenceChange?: (presences: PresenceState[]) => void
}

let presenceSnapshot: PresenceState[] = []
const presenceListeners = new Set<() => void>()

function setPresenceSnapshot(next: PresenceState[]) {
  presenceSnapshot = next
  presenceListeners.forEach(listener => listener())
}

function subscribePresence(listener: () => void) {
  presenceListeners.add(listener)
  return () => presenceListeners.delete(listener)
}

function getPresenceSnapshot() {
  return presenceSnapshot
}

export function useGlobalPresenceSnapshot() {
  return useSyncExternalStore(subscribePresence, getPresenceSnapshot, getPresenceSnapshot)
}

export function useGlobalPresence({
  adminId,
  adminName,
  adminRole,
  currentEventId = null,
  currentEventName = null,
  onPresenceChange,
}: UseGlobalPresenceOptions) {
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel('presence:global')
    channelRef.current = channel

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceState>()
        const presences = Object.values(state).flat()
        setPresenceSnapshot(presences)
        onPresenceChange?.(presences)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            admin_id: adminId,
            admin_name: adminName,
            admin_role: adminRole,
            current_event_id: currentEventId,
            current_event_name: currentEventName,
          } satisfies PresenceState)
        }
      })

    const handleBeforeUnload = () => {
      channel.untrack()
    }
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      channel.untrack()
      supabase.removeChannel(channel)
    }
  }, [adminId, adminName, adminRole, currentEventId, currentEventName, onPresenceChange])

  useEffect(() => {
    if (!channelRef.current) return
    channelRef.current.track({
      admin_id: adminId,
      admin_name: adminName,
      admin_role: adminRole,
      current_event_id: currentEventId,
      current_event_name: currentEventName,
    } satisfies PresenceState)
  }, [currentEventId, currentEventName, adminId, adminName, adminRole])
}
