'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { PresenceState, AdminRole } from '@/types'

// ── Presence snapshot (who's online) ─────────────────────────────────────────
let presenceSnapshot: PresenceState[] = []
const presenceListeners = new Set<() => void>()

function setPresenceSnapshot(next: PresenceState[]) {
  presenceSnapshot = next
  presenceListeners.forEach(l => l())
}

function subscribePresence(listener: () => void) {
  presenceListeners.add(listener)
  return () => presenceListeners.delete(listener)
}

function getPresenceSnapshot() { return presenceSnapshot }

export function useGlobalPresenceSnapshot() {
  return useSyncExternalStore(subscribePresence, getPresenceSnapshot, getPresenceSnapshot)
}

// ── Editing state (who is actively editing a cell) ────────────────────────────
// Delivered via Broadcast on the SAME presence:global channel to avoid
// any Supabase Realtime authorization issues with separate channel names.
let editingStateMap: Record<string, boolean> = {}
const editingListeners = new Set<() => void>()

function setEditing(adminId: string, isEditing: boolean) {
  editingStateMap = { ...editingStateMap, [adminId]: isEditing }
  editingListeners.forEach(l => l())
}

function subscribeEditingState(listener: () => void) {
  editingListeners.add(listener)
  return () => editingListeners.delete(listener)
}

function getEditingStateSnapshot() { return editingStateMap }

export function useEditingStateSnapshot() {
  return useSyncExternalStore(subscribeEditingState, getEditingStateSnapshot, getEditingStateSnapshot)
}

// Module-level refs — one global channel per tab, set on mount, cleared on unmount
let globalChannel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null
let selfAdminId: string | null = null

// Called by usePresence when a cell lock is acquired or released.
// Sends on the already-established presence:global channel so there are
// no authorization issues with a separate channel name.
export function updateGlobalIsEditing(isEditing: boolean) {
  if (!globalChannel || !selfAdminId) return
  // Update own state immediately — zero latency for self
  setEditing(selfAdminId, isEditing)
  // Broadcast to all other connected clients
  globalChannel.send({
    type: 'broadcast',
    event: 'editing_state',
    payload: { admin_id: selfAdminId, is_editing: isEditing },
  })
}

// ── Hook ──────────────────────────────────────────────────────────────────────

interface UseGlobalPresenceOptions {
  adminId: string
  adminName: string
  adminRole: AdminRole
  adminAvatarUrl?: string | null
  currentEventId?: string | null
  currentEventName?: string | null
  onPresenceChange?: (presences: PresenceState[]) => void
}

export function useGlobalPresence({
  adminId,
  adminName,
  adminRole,
  adminAvatarUrl = null,
  currentEventId = null,
  currentEventName = null,
  onPresenceChange,
}: UseGlobalPresenceOptions) {
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)

  useEffect(() => {
    const supabase = createClient()
    // Single channel handles both Presence (online status) and
    // Broadcast (editing state) — reusing one channel avoids separate
    // channel authorization and halves the number of WS subscriptions.
    const channel = supabase.channel('presence:global', {
      config: { broadcast: { self: false, ack: false } },
    })
    channelRef.current = channel
    globalChannel = channel
    selfAdminId = adminId

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceState>()
        const presences = Object.values(state).flat()
        setPresenceSnapshot(presences)
        onPresenceChange?.(presences)
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        // Auto-clear editing state when an admin disconnects
        for (const p of leftPresences as unknown as PresenceState[]) {
          if (editingStateMap[p.admin_id]) setEditing(p.admin_id, false)
        }
      })
      .on('broadcast', { event: 'editing_state' }, ({ payload }) => {
        const { admin_id, is_editing } = payload as { admin_id: string; is_editing: boolean }
        if (admin_id) setEditing(admin_id, is_editing)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            admin_id: adminId,
            admin_name: adminName,
            admin_role: adminRole,
            admin_avatar_url: adminAvatarUrl,
            current_event_id: currentEventId,
            current_event_name: currentEventName,
          } satisfies PresenceState)
        }
      })

    const handleBeforeUnload = () => channel.untrack()
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      channel.untrack()
      supabase.removeChannel(channel)
      channelRef.current = null
      globalChannel = null
      selfAdminId = null
      editingStateMap = {}
      editingListeners.forEach(l => l())
    }
  }, [adminId, adminName, adminRole, adminAvatarUrl, currentEventId, currentEventName, onPresenceChange])

  // Re-track when event context changes (e.g. navigating to score entry)
  useEffect(() => {
    if (!channelRef.current) return
    channelRef.current.track({
      admin_id: adminId,
      admin_name: adminName,
      admin_role: adminRole,
      admin_avatar_url: adminAvatarUrl,
      current_event_id: currentEventId,
      current_event_name: currentEventName,
    } satisfies PresenceState)
  }, [currentEventId, currentEventName, adminId, adminName, adminRole])
}
