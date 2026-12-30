'use client'

import { useEffect, useState } from 'react'
import type { StreamConfig } from '@/types'
import { Icon } from '@/components/ui/icons'
import { WINNER_THEMES, WinnersDecor, type WinnerTheme } from '../winners/WinnersClient'
import winnerStyles from '../winners/WinnersClient.module.css'
import styles from './ScoreboardClient.module.css'

type Mode = 'auto' | 'countdown' | 'live'

const DEFAULT_STREAMS: StreamConfig[] = [
  { on: false, name: 'Main Stage', url: '' },
  { on: false, name: 'Cam 2', url: '' },
  { on: false, name: 'Cam 3', url: '' },
]

function defaultStartIso() {
  const date = new Date(Date.now() + (2 * 24 + 6) * 3600 * 1000)
  date.setSeconds(0, 0)
  return date.toISOString().slice(0, 16)
}

function youtubeId(url: string) {
  if (!url) return null
  const value = url.trim()
  const match = value.match(/(?:youtu\.be\/|v=|\/live\/|\/embed\/|\/shorts\/)([\w-]{11})/)
  if (match) return match[1]
  return /^[\w-]{11}$/.test(value) ? value : null
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function useNow(active: boolean) {
  const [now, setNow] = useState(0)

  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    if (!active) return undefined
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [active])

  return now
}

function Countdown({ target, eventName, theme, startISO, createdAtMs }: { target: number; eventName: string; theme: WinnerTheme; startISO: string; createdAtMs: number }) {
  const now = useNow(true)
  const diff = Math.max(0, target - now)
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)
  const seconds = Math.floor((diff % 60000) / 1000)

  const total = Math.max(1, target - createdAtMs)
  const elapsed = Math.min(total, now - createdAtMs)
  const progress = Math.max(0, Math.min(100, (elapsed / total) * 100))
  const cells: Array<[number, string]> = [
    [days, 'Days'],
    [hours, 'Hours'],
    [minutes, 'Minutes'],
    [seconds, 'Seconds'],
  ]
  const when = new Date(startISO).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

  return (
    <div className={styles.wrap}>
      <WinnersDecor theme={theme} />
      <div className={`${winnerStyles.content} ${styles.content}`}>
        <div className={`${styles.head} ${styles.fade}`}>
          <span className={styles.badge}>
            <Icon name="lock" size={15} />
            Scoreboard locked
          </span>
          <h1 className={styles.title}>Results go live when the event begins</h1>
          <p className={styles.sub}>
            The leaderboard is sealed until the <b>{eventName || WINNER_THEMES[theme].title}</b> kicks off. Sit tight - the countdown is on.
          </p>
        </div>

        <div className={`${styles.countdownGrid} ${styles.fade}`} style={{ transitionDelay: '0.12s' }}>
          {cells.map(([value, label], index) => (
            <div className={styles.countdownGroup} key={label}>
              <div className={styles.countdownCell}>
                <div className={styles.countdownNumber}>{pad(value)}</div>
                <div className={styles.countdownLabel}>{label}</div>
              </div>
              {index < cells.length - 1 && <div className={styles.countdownSep}>:</div>}
            </div>
          ))}
        </div>

        <div className={`${styles.countdownFoot} ${styles.fade}`} style={{ transitionDelay: '0.24s' }}>
          <div className={styles.when}>
            Starts <b>{when}</b>
          </div>
          <div className={styles.progress}>
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Stream({ stream, index }: { stream: Partial<StreamConfig>; index: number }) {
  const id = youtubeId(stream.url ?? '')

  return (
    <div className={`${styles.stream} ${styles.fade}`} style={{ transitionDelay: `${0.1 + index * 0.1}s` }}>
      <div className={styles.streamHead}>
        <span className={styles.liveDot} />
        <span className={styles.streamName}>{stream.name || `Stream ${index + 1}`}</span>
        <span className={styles.streamTag}>Live</span>
      </div>
      <div className={styles.streamFrame}>
        {id ? (
          <iframe
            src={`https://www.youtube.com/embed/${id}?autoplay=0&rel=0`}
            title={stream.name || 'Live stream'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className={styles.streamEmpty}>
            <span className={styles.youtubeMark} />
            Add a YouTube live URL in Tweaks
          </div>
        )}
      </div>
    </div>
  )
}

function Live({ eventName, theme, streams }: { eventName: string; theme: WinnerTheme; streams: StreamConfig[] }) {
  const activeStreams = streams.filter((stream) => stream.on)
  const streamCount = Math.max(1, activeStreams.length)

  return (
    <div className={`${styles.wrap} ${styles.liveWrap}`}>
      <WinnersDecor theme={theme} />
      <div className={`${winnerStyles.content} ${styles.content} ${styles.liveContent}`}>
        <div className={`${styles.head} ${styles.fade}`}>
          <span className={styles.liveBadge}>
            <span className={styles.liveDot} />
            Live now
          </span>
          <h1 className={styles.title}>{eventName || WINNER_THEMES[theme].title}</h1>
          <p className={styles.sub}>The event is underway. Final standings publish here the moment scoring wraps.</p>
        </div>

        <div className={`${styles.liveStreams} ${styles[`streams${streamCount}`]}`}>
          {activeStreams.length > 0 ? activeStreams.map((stream, index) => <Stream key={`${stream.name}-${index}`} stream={stream} index={index} />) : <Stream stream={{}} index={0} />}
        </div>

        <div className={`${styles.liveNote} ${styles.fade}`} style={{ transitionDelay: '0.4s' }}>
          <b>Scoreboard updates live</b> · results unlock at the final whistle
        </div>
      </div>
    </div>
  )
}

function ScoreboardTweaks({
  theme,
  setTheme,
  mode,
  setMode,
  startISO,
  setStartISO,
  streams,
  setStreams,
  isLive,
  saving,
  onSave,
  onClose,
}: {
  theme: WinnerTheme
  setTheme: (theme: WinnerTheme) => void
  mode: Mode
  setMode: (mode: Mode) => void
  startISO: string
  setStartISO: (value: string) => void
  streams: StreamConfig[]
  setStreams: (streams: StreamConfig[]) => void
  isLive: boolean
  saving: boolean
  onSave: () => void
  onClose: () => void
}) {
  const themes = Object.entries(WINNER_THEMES) as Array<[WinnerTheme, { label: string }]>
  const modes: Array<[Mode, string]> = [
    ['auto', 'Auto'],
    ['countdown', 'Countdown'],
    ['live', 'Live'],
  ]
  const MAX_STREAMS = 15
  const updateStream = (targetIndex: number, patch: Partial<StreamConfig>) => {
    setStreams(streams.map((stream, index) => (index === targetIndex ? { ...stream, ...patch } : stream)))
  }
  const addStream = () => {
    if (streams.length >= MAX_STREAMS) return
    setStreams([...streams, { on: false, name: `Stream ${streams.length + 1}`, url: '' }])
  }
  const removeStream = (targetIndex: number) => {
    setStreams(streams.filter((_, index) => index !== targetIndex))
  }
  const quickStart = (hours: number) => {
    const date = new Date(Date.now() + hours * 3600000)
    date.setSeconds(0, 0)
    setStartISO(date.toISOString().slice(0, 16))
  }

  return (
    <div className={styles.tweaks}>
      <h4>
        Tweaks
        <button type="button" className={styles.closeTweaks} onClick={onClose} aria-label="Close tweaks">
          <Icon name="x" size={14} />
        </button>
      </h4>

      <div className={styles.tweakLabel}>Theme</div>
      <div className={styles.segmented}>
        {themes.map(([id, config]) => (
          <button key={id} type="button" className={theme === id ? styles.on : ''} onClick={() => setTheme(id)}>
            {config.label}
          </button>
        ))}
      </div>

      <div className={styles.tweakLabel}>State {mode === 'auto' ? (isLive ? '· now live' : '· counting down') : ''}</div>
      <div className={`${styles.segmented} ${styles.modeSegmented}`}>
        {modes.map(([id, label]) => (
          <button key={id} type="button" className={mode === id ? styles.on : ''} onClick={() => setMode(id)}>
            {label}
          </button>
        ))}
      </div>

      {mode !== 'live' && (
        <>
          <div className={styles.tweakLabel}>Event start</div>
          <input className={styles.tweakInput} type="datetime-local" value={startISO} onChange={(event) => setStartISO(event.target.value)} />
          <div className={styles.quickStarts}>
            {[
              ['+1h', 1],
              ['+1d', 24],
              ['+3d', 72],
            ].map(([label, hours]) => (
              <button key={label} type="button" className={styles.tweakButton} onClick={() => quickStart(Number(hours))}>
                {label}
              </button>
            ))}
          </div>
        </>
      )}

      <div className={styles.tweakLabel}>YouTube live streams ({streams.length}/{MAX_STREAMS})</div>
      {streams.map((stream, index) => (
        <div key={index} className={styles.streamTweak}>
          <div className={styles.tweakRow}>
            <input className={styles.streamNameInput} value={stream.name} onChange={(event) => updateStream(index, { name: event.target.value })} placeholder={`Stream ${index + 1}`} />
            <button type="button" aria-label={`Toggle stream ${index + 1}`} className={`${styles.toggle} ${stream.on ? styles.on : ''}`} onClick={() => updateStream(index, { on: !stream.on })} />
            <button type="button" aria-label={`Remove stream ${index + 1}`} className={styles.removeStream} onClick={() => removeStream(index)}>
              <Icon name="x" size={11} />
            </button>
          </div>
          {stream.on && (
            <input
              className={`${styles.streamNameInput} ${styles.streamUrlInput}`}
              value={stream.url}
              onChange={(event) => updateStream(index, { url: event.target.value })}
              placeholder="YouTube URL or video ID"
            />
          )}
        </div>
      ))}
      {streams.length < MAX_STREAMS && (
        <button type="button" className={styles.tweakButton} onClick={addStream} style={{ justifyContent: 'center' }}>
          <Icon name="plus" size={13} />
          Add stream
        </button>
      )}

      <button type="button" className={styles.tweakButton} onClick={onSave} disabled={saving} style={{ marginTop: 8, width: '100%', justifyContent: 'center', fontWeight: 600 }}>
        {saving ? 'Saving…' : 'Save'}
      </button>
    </div>
  )
}

interface InitialConfig {
  eventName: string
  initialTheme: string
  initialMode: string
  initialStartISO: string
  initialStreams: StreamConfig[]
  initialCreatedAtMs: number
}

export function ScoreboardClient({ eventName, initialTheme, initialMode, initialStartISO, initialStreams, initialCreatedAtMs }: InitialConfig) {
  const [theme, setTheme] = useState<WinnerTheme>((initialTheme as WinnerTheme) || 'default')
  const [mode, setMode] = useState<Mode>((initialMode as Mode) || 'auto')
  const [startISO, setStartISO] = useState(initialStartISO)
  const [streams, setStreams] = useState<StreamConfig[]>(initialStreams.length ? initialStreams : DEFAULT_STREAMS)
  const [tweaksOpen, setTweaksOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [createdAtMs, setCreatedAtMs] = useState(initialCreatedAtMs)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 60)
    return () => window.clearTimeout(timer)
  }, [])

  const target = new Date(startISO).getTime()
  const now = useNow(mode === 'auto')
  const isLive = mode === 'live' || (mode === 'auto' && now >= target)

  useEffect(() => {
    const handler = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === '__activate_edit_mode') setTweaksOpen(true)
      if (event.data?.type === '__deactivate_edit_mode') setTweaksOpen(false)
    }
    window.addEventListener('message', handler)
    window.parent.postMessage({ type: '__edit_mode_available' }, '*')
    return () => window.removeEventListener('message', handler)
  }, [])

  async function handleSave() {
    setSaving(true)
    try {
      await fetch('/api/site-config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scoreboard_theme: theme,
          scoreboard_mode: mode,
          scoreboard_start_iso: startISO,
          scoreboard_streams: streams,
          scoreboard_created_at_ms: createdAtMs,
        }),
      })
    } finally {
      setSaving(false)
    }
  }

  function handleSetStartISO(value: string) {
    setStartISO(value)
    setCreatedAtMs(Date.now())
  }

  return (
    <main className={`${winnerStyles.stage} ${winnerStyles[theme]} ${styles.page} ${ready ? styles.ready : ''}`}>
      {isLive ? <Live eventName={eventName} theme={theme} streams={streams} /> : <Countdown target={target} eventName={eventName} theme={theme} startISO={startISO} createdAtMs={createdAtMs} />}

      {tweaksOpen && (
        <ScoreboardTweaks
          theme={theme}
          setTheme={setTheme}
          mode={mode}
          setMode={setMode}
          startISO={startISO}
          setStartISO={handleSetStartISO}
          streams={streams}
          setStreams={setStreams}
          isLive={isLive}
          saving={saving}
          onSave={handleSave}
          onClose={() => {
            setTweaksOpen(false)
            window.parent.postMessage({ type: '__edit_mode_dismissed' }, '*')
          }}
        />
      )}
    </main>
  )
}
