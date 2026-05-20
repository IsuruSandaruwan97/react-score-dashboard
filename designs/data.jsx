// Mock data for BLOCKBOARD
const EVENTS = [
  {
    id: "vesak-2025",
    name: "Vesak Minecraft Event 2025",
    description: "Annual community Vesak celebration build & survival challenge.",
    color: "#ec5751",
    rounds: 5,
    players: 84,
    status: "active",
    createdAt: "2025-04-12",
    createdBy: "Nimesh Fernando",
    highestScore: 487,
    avgScore: 312,
  },
  {
    id: "awurudu-2025",
    name: "Awurudu Build Showdown",
    description: "Sinhala & Tamil New Year themed creative builds.",
    color: "#f5b945",
    rounds: 4,
    players: 62,
    status: "active",
    createdAt: "2025-03-28",
    createdBy: "Nimesh Fernando",
    highestScore: 412,
    avgScore: 285,
  },
  {
    id: "redstone-cup",
    name: "Redstone Cup — Spring",
    description: "Engineering-focused contraption competition.",
    color: "#b56bd4",
    rounds: 6,
    players: 48,
    status: "active",
    createdAt: "2025-02-14",
    createdBy: "Priya Wijesinghe",
    highestScore: 524,
    avgScore: 340,
  },
  {
    id: "skyblock-winter",
    name: "Skyblock Survival — Winter",
    description: "Limited-resource survival across 5 skyblock maps.",
    color: "#7ab8e6",
    rounds: 5,
    players: 36,
    status: "disabled",
    createdAt: "2024-12-01",
    createdBy: "Nimesh Fernando",
    highestScore: 0,
    avgScore: 0,
  },
  {
    id: "pvp-classic",
    name: "PVP Classic Tournament",
    description: "Bracket-style PVP, double elimination.",
    color: "#6bce4d",
    rounds: 3,
    players: 24,
    status: "disabled",
    createdAt: "2024-11-04",
    createdBy: "Priya Wijesinghe",
    highestScore: 0,
    avgScore: 0,
  },
];

const ROUNDS_BY_EVENT = {
  "vesak-2025": [
    { id: "r1", name: "Round 1 — Lantern Build", status: "active", criteria: [
      { name: "Creativity", max: 100 },
      { name: "Theme Adherence", max: 80 },
      { name: "Build Quality", max: 100 },
    ]},
    { id: "r2", name: "Round 2 — Temple Build", status: "active", criteria: [
      { name: "Detail", max: 100 },
      { name: "Scale", max: 80 },
      { name: "Materials", max: 60 },
      { name: "Lighting", max: 50 },
    ]},
    { id: "r3", name: "Round 3 — Procession Diorama", status: "active", criteria: [
      { name: "Storytelling", max: 100 },
      { name: "Composition", max: 80 },
      { name: "Animation", max: 70 },
    ]},
    { id: "r4", name: "Round 4 — Bodhi Tree Garden", status: "disabled", criteria: [
      { name: "Realism", max: 100 },
      { name: "Tranquility", max: 80 },
    ]},
    { id: "r5", name: "Round 5 — Finale Showcase", status: "disabled", criteria: [
      { name: "Overall Vision", max: 100 },
      { name: "Polish", max: 80 },
      { name: "Crowd Vote", max: 60 },
    ]},
  ],
};

const PLAYERS = [
  { id: 1, name: "Kasun Silva",     email: "kasun.silva@gmail.com",  ign: "DiamondKing",   event: "vesak-2025", addedBy: "Priya Wijesinghe", addedOn: "May 02, 2025", scores: { r1: 248, r2: 256, r3: 218 } },
  { id: 2, name: "Tharushi Perera", email: "tharushi.p@gmail.com",    ign: "EnderQueen",    event: "vesak-2025", addedBy: "Nimesh Fernando",  addedOn: "May 02, 2025", scores: { r1: 232, r2: 264, r3: 240 } },
  { id: 3, name: "Ravindu Jayalath",email: "ravi.j@gmail.com",        ign: "RedstoneRev",   event: "vesak-2025", addedBy: "Priya Wijesinghe", addedOn: "May 03, 2025", scores: { r1: 220, r2: 252, r3: 226 } },
  { id: 4, name: "Sahan Bandara",   email: "sahan.b@gmail.com",       ign: "NetherWolf",    event: "vesak-2025", addedBy: "Priya Wijesinghe", addedOn: "May 03, 2025", scores: { r1: 210, r2: 230, r3: 215 } },
  { id: 5, name: "Dilini Kumara",   email: "dilini.k@gmail.com",      ign: "PixelDilly",    event: "vesak-2025", addedBy: "Nimesh Fernando",  addedOn: "May 04, 2025", scores: { r1: 205, r2: 220, r3: 198 } },
  { id: 6, name: "Hashan Ekanayake",email: "hashan.e@gmail.com",      ign: "BlockHash",     event: "vesak-2025", addedBy: "Nimesh Fernando",  addedOn: "May 04, 2025", scores: { r1: 198, r2: 210, r3: 192 } },
  { id: 7, name: "Sashi Madurangi", email: "sashi.m@gmail.com",       ign: "EmeraldSash",   event: "vesak-2025", addedBy: "Priya Wijesinghe", addedOn: "May 05, 2025", scores: { r1: 188, r2: 200, r3: 184 } },
  { id: 8, name: "Mohammed Faris",  email: "faris.m@gmail.com",       ign: "ObsidianF",     event: "vesak-2025", addedBy: "Nimesh Fernando",  addedOn: "May 05, 2025", scores: { r1: 180, r2: 195, r3: 178 } },
  { id: 9, name: "Anjali Senanayake",email:"anjali.s@gmail.com",      ign: "QuartzCraft",   event: "awurudu-2025", addedBy: "Priya Wijesinghe", addedOn: "Apr 18, 2025", scores: {} },
  { id: 10,name: "Buddhika Rathnayake",email:"buddhi.r@gmail.com",    ign: "CopperBuddy",   event: "awurudu-2025", addedBy: "Nimesh Fernando", addedOn: "Apr 18, 2025", scores: {} },
  { id: 11,name: "Iresh Karunaratne",email:"iresh.k@gmail.com",       ign: "LapisPrince",   event: "awurudu-2025", addedBy: "Priya Wijesinghe", addedOn: "Apr 19, 2025", scores: {} },
  { id: 12,name: "Nethmi Wickramasinghe",email:"nethmi.w@gmail.com",  ign: "AmethystN",     event: "redstone-cup", addedBy: "Priya Wijesinghe", addedOn: "Feb 22, 2025", scores: {} },
];

const ADMINS = [
  { id: 1, name: "Nimesh Fernando", email: "nimesh.f@blockboard.lk", role: "super",  status: "active",   lastActive: "Just now",      createdOn: "Jan 12, 2024", online: true,  inEvent: "vesak-2025", avatar: "NF", color: "coral" },
  { id: 2, name: "Priya Wijesinghe",email: "priya.w@blockboard.lk",  role: "super",  status: "active",   lastActive: "12 min ago",    createdOn: "Jan 12, 2024", online: true,  inEvent: null,         avatar: "PW", color: "voxel" },
  { id: 3, name: "Asanka Perera",   email: "asanka.p@blockboard.lk", role: "admin",  status: "active",   lastActive: "2 hours ago",   createdOn: "Mar 03, 2024", online: true,  inEvent: "vesak-2025", avatar: "AP", color: "gold" },
  { id: 4, name: "Dilshan Costa",   email: "dilshan.c@blockboard.lk",role: "admin",  status: "active",   lastActive: "5 hours ago",   createdOn: "Apr 18, 2024", online: false, inEvent: null,         avatar: "DC", color: "sky" },
  { id: 5, name: "Sandali Munasinghe",email:"sandali.m@blockboard.lk",role:"admin",  status: "active",   lastActive: "1 day ago",     createdOn: "Jun 09, 2024", online: true,  inEvent: "awurudu-2025", avatar: "SM", color: "plum" },
  { id: 6, name: "Kavindu Rajapaksa",email:"kavin.r@blockboard.lk",  role: "admin",  status: "disabled", lastActive: "3 weeks ago",   createdOn: "Aug 22, 2024", online: false, inEvent: null,         avatar: "KR", color: "coral" },
  { id: 7, name: "Ishara Liyanage", email: "ishara.l@blockboard.lk", role: "admin",  status: "active",   lastActive: "Never",         createdOn: "Apr 02, 2025", online: false, inEvent: null,         avatar: "IL", color: "voxel" },
  { id: 8, name: "John Perera",     email: "john.p@blockboard.lk",   role: "admin",  status: "disabled", lastActive: "1 month ago",   createdOn: "Feb 14, 2025", online: false, inEvent: null,         avatar: "JP", color: "gold" },
];

const AUDIT_LOG = [
  { id: 1, ts: "2025-05-19 14:32:18", user: "Asanka Perera",    role: "admin", action: "UPDATE", detail: "Updated score for player DiamondKing — Creativity: 85", ip: "192.168.1.42", relative: "2 min ago" },
  { id: 2, ts: "2025-05-19 14:28:02", user: "Nimesh Fernando",  role: "super", action: "ENABLE", detail: "Enabled Round 2 in Vesak Minecraft Event 2025",          ip: "192.168.1.10", relative: "6 min ago" },
  { id: 3, ts: "2025-05-19 14:14:55", user: "Priya Wijesinghe", role: "super", action: "CREATE", detail: "Added player Kasun Silva to Vesak Event",                 ip: "192.168.1.22", relative: "20 min ago" },
  { id: 4, ts: "2025-05-19 13:58:11", user: "Priya Wijesinghe", role: "super", action: "UPLOAD", detail: "Bulk uploaded 45 players to Awurudu Event",               ip: "192.168.1.22", relative: "38 min ago" },
  { id: 5, ts: "2025-05-19 12:42:30", user: "Sandali Munasinghe",role:"admin", action: "UPDATE", detail: "Updated score for player EnderQueen — Build Quality: 92", ip: "192.168.1.55", relative: "1 hour ago" },
  { id: 6, ts: "2025-05-19 11:20:08", user: "Nimesh Fernando",  role: "super", action: "CREATE", detail: "Created event: Vesak Minecraft Event 2025",               ip: "192.168.1.10", relative: "3 hours ago" },
  { id: 7, ts: "2025-05-19 10:14:02", user: "Nimesh Fernando",  role: "super", action: "DISABLE",detail: "Disabled admin John Perera",                              ip: "192.168.1.10", relative: "4 hours ago" },
  { id: 8, ts: "2025-05-19 09:48:50", user: "Asanka Perera",    role: "admin", action: "LOGIN",  detail: "Logged in successfully",                                  ip: "192.168.1.42", relative: "5 hours ago" },
  { id: 9, ts: "2025-05-18 22:11:09", user: "Dilshan Costa",    role: "admin", action: "LOGOUT", detail: "Logged out",                                              ip: "192.168.1.71", relative: "16 hours ago" },
  { id: 10,ts: "2025-05-18 20:02:33", user: "Priya Wijesinghe", role: "super", action: "EXPORT", detail: "Exported scores for Vesak Event",                         ip: "192.168.1.22", relative: "18 hours ago" },
  { id: 11,ts: "2025-05-18 18:30:22", user: "Nimesh Fernando",  role: "super", action: "DELETE", detail: "Removed player NoobMaster from Awurudu Event",            ip: "192.168.1.10", relative: "Yesterday" },
  { id: 12,ts: "2025-05-18 17:00:00", user: "Asanka Perera",    role: "admin", action: "UPDATE", detail: "Updated score for player NetherWolf — Detail: 78",        ip: "192.168.1.42", relative: "Yesterday" },
];

const SESSIONS = [
  { id: 1, device: "Chrome on macOS",      location: "Colombo, LK",  lastActive: "Active now",  current: true },
  { id: 2, device: "Safari on iPhone 15",  location: "Colombo, LK",  lastActive: "2 hours ago", current: false },
  { id: 3, device: "Firefox on Windows",   location: "Kandy, LK",    lastActive: "3 days ago",  current: false },
];

const LOGIN_HISTORY = [
  { ts: "May 19, 2025 09:48 AM", device: "Chrome on macOS",     ip: "192.168.1.42", status: "success" },
  { ts: "May 18, 2025 04:22 PM", device: "Chrome on macOS",     ip: "192.168.1.42", status: "success" },
  { ts: "May 18, 2025 04:21 PM", device: "Chrome on macOS",     ip: "192.168.1.42", status: "failed"  },
  { ts: "May 17, 2025 09:12 AM", device: "Safari on iPhone 15", ip: "203.94.71.10", status: "success" },
  { ts: "May 15, 2025 02:48 PM", device: "Chrome on macOS",     ip: "192.168.1.42", status: "success" },
  { ts: "May 14, 2025 11:30 AM", device: "Firefox on Windows",  ip: "192.168.1.71", status: "success" },
  { ts: "May 12, 2025 08:05 AM", device: "Chrome on macOS",     ip: "192.168.1.42", status: "success" },
];

const PRESET_COLORS = ["#2d1518", "#1a1a2e", "#16213e", "#0f3460", "#1b4332", "#3d1b1f", "#4a1942", "#1f1f1f"];

window.BBDATA = { EVENTS, ROUNDS_BY_EVENT, PLAYERS, ADMINS, AUDIT_LOG, SESSIONS, LOGIN_HISTORY, PRESET_COLORS };
