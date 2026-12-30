'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createChannel, type RealtimeChannel } from '@/lib/realtime/client'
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
// Delivered as a broadcast on the presence:global channel.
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
let globalChannel: RealtimeChannel | null = null
let selfAdminId: string | null = null

// Called by usePresence when a cell lock is acquired or released.
export function updateGlobalIsEditing(isEditing: boolean) {
  if (!globalChannel || !selfAdminId) return
  // Update own state immediately — zero latency for self
  setEditing(selfAdminId, isEditing)
  // Broadcast to all other connected clients
  globalChannel.send('editing_state', { admin_id: selfAdminId, is_editing: isEditing })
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
  const channelRef = useRef<RealtimeChannel | null>(null)

  useEffect(() => {
    // One channel carries both presence (online status) and broadcasts (editing state).
    const channel = createChannel('presence:global')
    channelRef.current = channel
    globalChannel = channel
    selfAdminId = adminId

    channel
      .onPresenceSync(() => {
        const state = channel.presenceState<PresenceState>()
        const presences = Object.values(state).flat()
        setPresenceSnapshot(presences)
        onPresenceChange?.(presences)
      })
      .onPresenceLeave(({ leftPresences }) => {
        // Auto-clear editing state when an admin disconnects
        for (const p of leftPresences as unknown as PresenceState[]) {
          if (editingStateMap[p.admin_id]) setEditing(p.admin_id, false)
        }
      })
      .onBroadcast('editing_state', ({ payload }) => {
        const { admin_id, is_editing } = payload as { admin_id: string; is_editing: boolean }
        if (admin_id) setEditing(admin_id, is_editing)
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          channel.track({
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
      channel.unsubscribe()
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
