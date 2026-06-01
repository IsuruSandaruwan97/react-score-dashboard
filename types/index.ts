export type AdminRole = 'super_admin' | 'admin'

export interface AdminInvite {
  id: string
  email: string
  full_name: string
  role: AdminRole
  invited_by: string
  invited_by_name: string
  expires_at: string
  accepted_at: string | null
  created_at: string
}

export type AuditAction =
  | 'LOGIN'
  | 'LOGOUT'
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'ENABLE'
  | 'DISABLE'
  | 'UPLOAD'
  | 'EXPORT'

export interface Admin {
  id: string
  name: string
  email: string
  emailVerified: boolean
  createdAt: string
  updatedAt: string
  role: AdminRole
  is_active: boolean
  last_active_at: string | null
  avatar_url: string | null
  background_color: string | null
}

export interface Event {
  id: string
  name: string
  description: string | null
  banner_color: string
  is_enabled: boolean
  external_api_enabled: boolean
  external_api_ign_field: string
  external_api_round_id: string | null
  external_api_criterion_id: string | null
  created_at: string
  created_by: string
}

export interface Round {
  id: string
  event_id: string
  name: string
  order_index: number
  is_enabled: boolean
  created_at: string
}

export interface ScoringCriterion {
  id: string
  round_id: string
  name: string
  max_score: number | null
  order_index: number
  created_at: string
}

export interface PlayerFieldDefinition {
  id: string
  event_id: string
  field_name: string
  field_type: 'text' | 'email' | 'number' | 'url'
  is_required: boolean
  is_primary: boolean
  order_index: number
  created_at: string
}

export interface Player {
  id: string
  event_id: string
  field_values: Record<string, string | number>
  added_by: string
  created_at: string
}

export interface Score {
  id: string
  player_id: string
  criterion_id: string
  score: number | null
  updated_by: string | null
  updated_at: string
}

export interface ScoreLock {
  id: string
  player_id: string
  criterion_id: string
  locked_by: string
  locked_by_name: string
  locked_at: string
}

export interface Settings {
  id: string
  background_color: string
  scoreboard_count: number
  scoreboard_title: string
  updated_at: string
  updated_by: string | null
}

export interface StreamConfig {
  on: boolean
  name: string
  url: string
}

export interface SiteConfig {
  id: string
  site_name: string
  logo_char: string
  logo_url: string | null
  logo_width: number
  logo_height: number
  site_title: string
  site_description: string
  login_headline: string
  login_subtext: string
  cursor_tracking_enabled: boolean
  scoreboard_theme: string
  scoreboard_mode: string
  scoreboard_start_iso: string
  scoreboard_streams: StreamConfig[]
  scoreboard_created_at_ms: number
  winners_event_id: string | null
  winners_round_id: string | null
  winners_count: number
  winners_confetti: boolean
  winners_show_points: boolean
  updated_at: string
  updated_by: string | null
}

export interface AuditLog {
  id: string
  admin_id: string | null
  admin_name: string
  admin_role: string
  action: AuditAction
  target_type: string | null
  target_id: string | null
  details: string
  ip_address: string | null
  created_at: string
}

export interface LeaderboardEntry {
  player_id: string
  ign: string
  total_score: number
  rank: number
}

export interface PresenceState {
  admin_id: string
  admin_name: string
  admin_role: AdminRole
  admin_avatar_url: string | null
  current_event_id: string | null
  current_event_name: string | null
}

export interface ScorePresenceState {
  admin_id: string
  admin_name: string
  editing_player_id: string | null
  editing_criterion_id: string | null
}

export interface ScoreCursorPresenceState {
  admin_id: string
  admin_name: string
  cursor_x: number | null
  cursor_y: number | null
  cursor_updated_at: number | null
}

export interface ScorePresenceCursor {
  admin_id: string
  admin_name: string
  cursor_x: number
  cursor_y: number
}

export interface ScoreUpdateBroadcast {
  type: 'SCORE_UPDATE'
  player_id: string
  criterion_id: string
  score: number
  updated_by: string
}

export type LockedCellsMap = Record<string, string>
export type ScoresMap = Record<string, number | null>
