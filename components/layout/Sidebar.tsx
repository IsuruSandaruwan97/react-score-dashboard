"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { getInitials, getAvatarColor } from "@/lib/utils";
import { useAdmin } from "@/components/layout/AdminContext";
import type { Admin, SiteConfig } from "@/types";

const NAV_ITEMS = [
  { id: "home", label: "Dashboard", icon: "home", href: "/dashboard" },
  {
    id: "events",
    label: "Events",
    icon: "events",
    href: "/events",
    superOnly: true,
  },
  { id: "players", label: "Participants", icon: "players", href: "/players" },
  { id: "scores", label: "Scores", icon: "scores", href: "/scores" },
  {
    id: "admins",
    label: "Admins",
    icon: "admins",
    href: "/admins",
    superOnly: true,
  },
  {
    id: "audit",
    label: "Audit Log",
    icon: "audit",
    href: "/audit-log",
    superOnly: true,
  },
  { id: "settings", label: "Settings", icon: "settings", href: "/settings" },
];

interface SidebarProps {
  admin: Admin;
  siteConfig: SiteConfig | null;
  onLogout: () => void;
}

export function Sidebar({
  admin: initialAdmin,
  siteConfig,
  onLogout,
}: SidebarProps) {
  const pathname = usePathname();
  const admin = useAdmin();

  function isActive(href: string) {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/events")
      return pathname.startsWith("/events") && !pathname.includes("/scores");
    return pathname.startsWith(href);
  }

  const visibleItems = NAV_ITEMS.filter(
    (i) => !i.superOnly || admin.role === "super_admin",
  );

  return (
    <nav className="bb-nav">
      <Link
        href="/dashboard"
        className={`bb-logo${siteConfig?.logo_url ? " bb-logo-image" : ""}`}
        title={siteConfig?.site_name ?? "BLOCKBOARD"}
      >
        {siteConfig?.logo_url ? (
          <img
            src={siteConfig.logo_url}
            alt={siteConfig.site_name ?? "Logo"}
            width={siteConfig.logo_width ?? 28}
            height={siteConfig.logo_height ?? 28}
            style={{ objectFit: "contain", display: "block" }}
          />
        ) : (
          (siteConfig?.logo_char ?? "B")
        )}
      </Link>
      {visibleItems.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={`bb-nav-btn${isActive(item.href) ? " active" : ""}`}
          title={item.label}
        >
          <Icon name={item.icon} size={19} />
          <span className="tip">{item.label}</span>
        </Link>
      ))}
      <div className="bb-nav-spacer" />
      <button className="bb-nav-btn" onClick={onLogout} title="Sign out">
        <Icon name="logout" size={19} />
        <span className="tip">Sign out</span>
      </button>
      <Link href="/profile" className="bb-nav-avatar" title={admin.name}>
        {admin.avatar_url ? (
          <img
            src={admin.avatar_url}
            alt={admin.name}
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              objectFit: "cover",
            }}
          />
        ) : (
          getInitials(admin.name)
        )}
      </Link>
    </nav>
  );
}
