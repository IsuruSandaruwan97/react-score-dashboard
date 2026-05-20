"use client";

import { useState, useCallback } from "react";
import { useGlobalPresence, useEditingStateSnapshot } from "@/hooks/useGlobalPresence";
import { getInitials, getAvatarColor } from "@/lib/utils";
import { Icon } from "@/components/ui/icons";
import type { PresenceState, Admin } from "@/types";

interface Props {
  admin: Pick<Admin, "id" | "name" | "role">;
}

export function GlobalPresenceRail({ admin }: Props) {
  const [presences, setPresences] = useState<PresenceState[]>([]);
  const editingState = useEditingStateSnapshot();

  const handlePresenceChange = useCallback((p: PresenceState[]) => {
    setPresences(p);
  }, []);

  useGlobalPresence({
    adminId: admin.id,
    adminName: admin.name,
    adminRole: admin.role,
    onPresenceChange: handlePresenceChange,
  });

  const onlineAdmins = Array.from(
    new Map(presences.map((p) => [p.admin_id, p])).values(),
  );
  const others = onlineAdmins.filter((p) => p.admin_id !== admin.id);
  const onlineCount = onlineAdmins.length;

  return (
    <>
      <div
        className="bb-rail-section"
        title={`${onlineCount} admin${onlineCount !== 1 ? "s" : ""} online`}
      >
        <Icon name="players" size={20} />
        <span className="count">{onlineCount}</span>
      </div>

      {others.map((p) => {
        const isEditing = !!editingState[p.admin_id];
        const isScoring = !!p.current_event_id;
        return (
          <div
            key={p.admin_id}
            className="bb-rail-user"
            title={`${p.admin_name}${isEditing ? " — editing a score" : isScoring ? ` — scoring ${p.current_event_name ?? ""}` : " — online"}`}
          >
            <div
              className={`bb-rail-avatar avatar ${getAvatarColor(p.admin_name)}`}
              style={{ fontSize: 12, fontWeight: 800 }}
            >
              {getInitials(p.admin_name)}
            </div>
            <div className={`bb-rail-status ${isEditing ? "editing" : "online"}`} />
            {isScoring && !isEditing && <span className="bb-rail-tag">SCORING</span>}
          </div>
        );
      })}
    </>
  );
}
