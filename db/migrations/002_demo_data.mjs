// @ts-check
// Demo content that shows each feature: users, events, players, judges, scores,
// winners and audit history. Only runs when SEED_DEMO=true.
// All people are fictional and all addresses use the reserved example.com domain.
import { randomBytes } from 'node:crypto'
import { createUser, hashPassword } from '../../scripts/lib/users.mjs'

export const enabled = () => process.env.SEED_DEMO === 'true'

const DAY = 86_400_000
/** @param {number} days */
const ago = days => new Date(Date.now() - days * DAY)

const NAMES = [
  'Emma Wilson', 'Lucas Martin', 'Sofia Rossi', 'Noah Schmidt', 'Olivia Brown', 'Mateo Garcia',
  'Chloe Dubois', 'Liam O\'Connor', 'Yuki Tanaka', 'Amara Okafor', 'Hugo Lindberg', 'Isabella Costa',
  'Ethan Clarke', 'Mia Novak', 'Daniel Kim', 'Zara Ahmed', 'Oscar Jensen', 'Elena Petrova',
  'Gabriel Santos', 'Hannah Fischer', 'Kwame Mensah', 'Laura van Dijk', 'Marco Bianchi', 'Grace Mitchell',
  'Tomas Horak', 'Leila Haddad', 'Jack Thompson', 'Ingrid Hansen', 'Diego Morales', 'Mei Chen',
  'Adam Kowalski', 'Nora Virtanen', 'Samuel Wright', 'Camila Torres', 'Felix Wagner', 'Aisha Bello',
  'Victor Moreau', 'Julia Santoro', 'Henry Collins', 'Thandi Nkosi', 'Erik Johansson', 'Lucia Fernandez',
  'Ryan Murphy', 'Hana Suzuki', 'Peter Nagy', 'Maya Cohen', 'Leo Laurent', 'Freya Andersen',
]
const COUNTRIES = ['Canada', 'France', 'Italy', 'Germany', 'Australia', 'Spain', 'Japan', 'Nigeria', 'Sweden', 'Brazil', 'United Kingdom', 'South Korea']

// Fixed seed, so every install gets the same scores.
let seed = 20260101
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
/** @param {number} min @param {number} max */
const between = (min, max) => min + Math.floor(random() * (max - min + 1))

/** @param {import('pg').Client} client */
export default async function seedDemo(client) {
  /** @param {string} table @param {Record<string, unknown>} values @returns {Promise<string>} */
  async function insert(table, values) {
    const keys = Object.keys(values)
    const { rows } = await client.query(
      `insert into ${table} (${keys.join(', ')}) values (${keys.map((_, i) => `$${i + 1}`).join(', ')}) returning id`,
      Object.values(values))
    return rows[0].id
  }

  // ── Users ──────────────────────────────────────────────────────────────────
  const password = process.env.DEMO_PASSWORD || randomBytes(9).toString('base64url')
  if (password.length < 8) throw new Error('DEMO_PASSWORD must be at least 8 characters')
  const passwordHash = await hashPassword(password)
  const superAdmin = { name: 'Alex Morgan', role: /** @type {const} */ ('super_admin'), email: 'alex.morgan@example.com' }
  const scorer = { name: 'Priya Nair', role: /** @type {const} */ ('admin'), email: 'priya.nair@example.com' }
  const helper = { name: 'James Carter', role: /** @type {const} */ ('admin'), email: 'james.carter@example.com' }
  const former = { name: 'Nina Keller', role: /** @type {const} */ ('admin'), email: 'nina.keller@example.com' }
  const superId = await createUser(client, { ...superAdmin, passwordHash, lastActiveAt: ago(0.02) })
  const scorerId = await createUser(client, { ...scorer, passwordHash, lastActiveAt: ago(0.1) })
  const helperId = await createUser(client, { ...helper, passwordHash, lastActiveAt: ago(1.3) })
  const formerId = await createUser(client, { ...former, passwordHash, lastActiveAt: ago(40), isActive: false })

  // ── Events ─────────────────────────────────────────────────────────────────
  /**
   * @param {{
   *   name: string, description: string, color: string, enabled: boolean, createdAt: Date, advance?: number,
   *   group: string, judges?: string[], people: string[],
   *   rounds: { name: string, enabled: boolean, criteria: [string, number][] }[]
   * }} spec
   */
  async function createEvent(spec) {
    const eventId = await insert('events', {
      name: spec.name, description: spec.description, banner_color: spec.color, is_enabled: spec.enabled,
      rounds_connected: Boolean(spec.advance), connected_rounds_advance_count: spec.advance ?? null,
      created_at: spec.createdAt, created_by: superId,
    })
    const rounds = []
    for (const [i, round] of spec.rounds.entries()) {
      const id = await insert('rounds', { event_id: eventId, name: round.name, order_index: i, is_enabled: round.enabled })
      const criteria = []
      for (const [j, [name, max]] of round.criteria.entries()) {
        criteria.push({ id: await insert('scoring_criteria', { round_id: id, name, max_score: max, order_index: j }), max })
      }
      rounds.push({ id, criteria })
    }
    const fields = [
      { field_name: 'Full Name', field_type: 'text', is_required: true, is_primary: true, is_sort_default: true },
      { field_name: 'Email', field_type: 'email', is_required: true, show_in_table: false },
      { field_name: 'Country', field_type: 'text' },
      { field_name: spec.group, field_type: 'text' },
    ]
    for (const [i, field] of fields.entries()) {
      await insert('player_field_definitions', { event_id: eventId, order_index: i, ...field })
    }
    const judges = []
    for (const [i, name] of (spec.judges ?? []).entries()) {
      judges.push(await insert('event_judges', { event_id: eventId, name, order_index: i }))
    }
    return { eventId, rounds, judges }
  }

  /** @param {string} eventId @param {string[]} people @param {string} group @param {string[]} groups @param {Date} at */
  async function addPlayers(eventId, people, group, groups, at) {
    const players = []
    for (const [i, name] of people.entries()) {
      const id = await insert('players', {
        event_id: eventId, added_by: i % 3 ? scorerId : helperId, created_at: new Date(at.getTime() + i * 60_000),
        field_values: JSON.stringify({
          'Full Name': name,
          Email: `${name.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.')}@example.com`,
          Country: COUNTRIES[i % COUNTRIES.length],
          [group]: groups[i % groups.length],
        }),
      })
      // Skill keeps a player's results consistent from round to round.
      players.push({ id, skill: 0.55 + random() * 0.38 })
    }
    return players
  }

  /**
   * Score a round. With judges, each one scores every criterion and the total is their sum.
   * @param {{ id: string, skill: number }[]} players
   * @param {{ criteria: { id: string, max: number }[] }} round
   * @param {string[]} judges
   */
  async function scoreRound(players, round, judges) {
    const totals = new Map()
    for (const player of players) {
      for (const criterion of round.criteria) {
        const mark = () => Math.min(criterion.max, Math.max(0, Math.round(criterion.max * (player.skill + (random() - 0.5) * 0.2))))
        let score = judges.length ? 0 : mark()
        for (const judge of judges) {
          const value = mark()
          score += value
          await insert('judge_scores', { player_id: player.id, criterion_id: criterion.id, judge_id: judge, score: value })
        }
        await insert('scores', { player_id: player.id, criterion_id: criterion.id, score, updated_by: scorerId })
        totals.set(player.id, (totals.get(player.id) ?? 0) + score)
      }
    }
    return totals
  }

  // 1. Finished event, scored directly. Feeds the public winners page.
  const culinaryPeople = NAMES.slice(0, 24)
  const culinary = await createEvent({
    name: 'International Culinary Cup 2026', color: '#e08e2b', enabled: true, createdAt: ago(60), group: 'Cuisine',
    description: 'Chefs from twelve countries, two rounds and one trophy. Completed, with the final standings on the winners page.',
    people: culinaryPeople,
    rounds: [
      { name: 'Signature Dish', enabled: true, criteria: [['Taste', 50], ['Presentation', 30], ['Technique', 20]] },
      { name: 'Mystery Basket', enabled: true, criteria: [['Taste', 50], ['Originality', 30], ['Timing', 20]] },
    ],
  })
  const chefs = await addPlayers(culinary.eventId, culinaryPeople, 'Cuisine', ['Modern', 'Classic', 'Pastry', 'Seafood'], ago(58))
  for (const round of culinary.rounds) await scoreRound(chefs, round, [])

  // 2. Audience voting through the external API.
  const photoPeople = NAMES.slice(24, 36)
  const photo = await createEvent({
    name: 'World Photography Awards 2026', color: '#4a87bd', enabled: true, createdAt: ago(20), group: 'Category',
    description: 'A jury score combined with audience votes, which arrive through the voting API.',
    people: photoPeople,
    rounds: [{ name: 'Exhibition', enabled: true, criteria: [['Composition', 50], ['Storytelling', 50], ['Audience Votes', 1]] }],
  })
  const [composition, storytelling, votes] = photo.rounds[0].criteria
  await client.query(
    `update events set external_api_enabled = true, external_api_ign_field = 'Full Name', external_api_round_id = $2, external_api_criterion_id = $3 where id = $1`,
    [photo.eventId, photo.rounds[0].id, votes.id])
  const photographers = await addPlayers(photo.eventId, photoPeople, 'Category', ['Nature', 'Portrait', 'Street'], ago(18))
  await scoreRound(photographers, { criteria: [composition, storytelling] }, [])
  for (const p of photographers) await insert('scores', { player_id: p.id, criterion_id: votes.id, score: between(8, 60) })

  // 3. In progress: connected rounds (top 8 advance) and a panel of three judges.
  const innovationPeople = NAMES.slice(0, 18).reverse()
  const innovation = await createEvent({
    name: 'Global Innovation Challenge 2026', color: '#ec5751', enabled: true, createdAt: ago(5), group: 'Team', advance: 8,
    description: 'Founders pitch, prototype and present. Three judges score every criterion and the top eight advance each round.',
    judges: ['Dr. Helen Brooks', 'Antonio Ricci', 'Sarah Lindqvist'], people: innovationPeople,
    rounds: [
      { name: 'Pitch', enabled: true, criteria: [['Idea', 10], ['Impact', 10], ['Delivery', 10]] },
      { name: 'Prototype', enabled: true, criteria: [['Functionality', 10], ['Design', 10]] },
      { name: 'Grand Final', enabled: false, criteria: [['Presentation', 10], ['Business Case', 10], ['Q&A', 10]] },
    ],
  })
  const founders = await addPlayers(innovation.eventId, innovationPeople, 'Team', ['Northstar', 'Blue Harbor', 'Evergreen', 'Lumen', 'Atlas', 'Horizon'], ago(4))
  const pitch = await scoreRound(founders, innovation.rounds[0], innovation.judges)
  const cutoff = [...pitch.values()].sort((a, b) => b - a)[7]
  const advancing = founders.filter(p => pitch.get(p.id) >= cutoff)
  // Three finalists are left unscored, so there is something to try on the score entry page.
  await scoreRound(advancing.slice(0, -3), innovation.rounds[1], innovation.judges)

  // 4. Upcoming: events and rounds start disabled.
  const sciencePeople = NAMES.slice(36)
  const science = await createEvent({
    name: 'Young Scientists World Fair 2027', color: '#3f9c2c', enabled: false, createdAt: ago(2), group: 'Field',
    description: 'Registration is open. The event stays hidden from admins until a Super Admin enables it.',
    people: sciencePeople,
    rounds: [
      { name: 'Project Review', enabled: false, criteria: [['Research', 40], ['Method', 30], ['Clarity', 30]] },
      { name: 'Live Demonstration', enabled: false, criteria: [['Demonstration', 60], ['Answers', 40]] },
    ],
  })
  await addPlayers(science.eventId, sciencePeople, 'Field', ['Physics', 'Biology', 'Chemistry', 'Climate'], ago(1))

  // ── Public pages and settings ──────────────────────────────────────────────
  const start = new Date(Date.now() + 7 * DAY)
  start.setUTCMinutes(0, 0, 0)
  await client.query(
    `update site_config set winners_event_id = $1, winners_count = 10, cursor_tracking_enabled = true,
       scoreboard_start_iso = $2, scoreboard_created_at_ms = $3, scoreboard_streams = $4`,
    [culinary.eventId, start.toISOString().slice(0, 16), Date.now(), JSON.stringify([
      { on: false, name: 'Main Stage', url: '' }, { on: false, name: 'Judges Panel', url: '' },
    ])])

  // ── Audit history ──────────────────────────────────────────────────────────
  const admins = { superAdmin: { id: superId, ...superAdmin }, scorer: { id: scorerId, ...scorer }, helper: { id: helperId, ...helper }, former: { id: formerId, ...former } }
  /** @type {[number, keyof typeof admins, string, string | null, string | null, string][]} */
  const history = [
    [60.1, 'superAdmin', 'LOGIN', null, null, `Successful login for ${superAdmin.name} (${superAdmin.email})`],
    [60, 'superAdmin', 'CREATE', 'event', culinary.eventId, 'Created event: International Culinary Cup 2026'],
    [59, 'superAdmin', 'ENABLE', 'event', culinary.eventId, 'Enabled event: International Culinary Cup 2026'],
    [58, 'scorer', 'UPLOAD', 'players', null, 'Bulk uploaded 24 participants to event: International Culinary Cup 2026'],
    [45, 'superAdmin', 'EXPORT', 'event', culinary.eventId, 'Exported scores for International Culinary Cup 2026'],
    [40.1, 'former', 'LOGIN', null, null, `Successful login for ${former.name} (${former.email})`],
    [39, 'superAdmin', 'DISABLE', 'admin', formerId, `Disabled admin: ${former.name}`],
    [20, 'superAdmin', 'CREATE', 'event', photo.eventId, 'Created event: World Photography Awards 2026'],
    [19, 'superAdmin', 'UPDATE', 'event', photo.eventId, 'Updated external voting API config: enabled=true, identifier_field=Full Name'],
    [5, 'superAdmin', 'CREATE', 'event', innovation.eventId, 'Created event: Global Innovation Challenge 2026'],
    [4.5, 'superAdmin', 'ENABLE', 'round', innovation.rounds[0].id, 'Enabled round: Pitch in event: Global Innovation Challenge 2026'],
    [4, 'helper', 'UPLOAD', 'players', null, 'Bulk uploaded 18 participants to event: Global Innovation Challenge 2026'],
    [2, 'superAdmin', 'CREATE', 'event', science.eventId, 'Created event: Young Scientists World Fair 2027'],
    [1.3, 'helper', 'LOGIN', null, null, `Successful login for ${helper.name} (${helper.email})`],
    [0.3, 'scorer', 'LOGIN', null, null, `Successful login for ${scorer.name} (${scorer.email})`],
    [0.2, 'scorer', 'UPDATE', 'score', null, `Updated score for participant ${innovationPeople[0]}, criterion Functionality: 24`],
    [0.02, 'superAdmin', 'LOGIN', null, null, `Successful login for ${superAdmin.name} (${superAdmin.email})`],
  ]
  for (const [days, who, action, targetType, targetId, details] of history) {
    const admin = admins[who]
    await insert('audit_logs', {
      admin_id: admin.id, admin_name: admin.name, admin_role: admin.role, action, target_type: targetType,
      target_id: targetId, details, ip_address: '192.0.2.10', created_at: ago(days),
    })
  }

  console.log(`  Demo logins: ${superAdmin.email} (Super Admin), ${scorer.email} (Admin)`)
  console.log(process.env.DEMO_PASSWORD ? '  Demo password: the value of DEMO_PASSWORD' : `  Demo password: ${password}`)
}
