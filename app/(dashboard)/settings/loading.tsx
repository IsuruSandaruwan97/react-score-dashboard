import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="bb-grid-aside-l">
      {/* Section nav */}
      <div className="bb-card tight" style={{ padding: 10, height: 'fit-content' }}>
        <div className="col" style={{ gap: 4 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', borderRadius: 11 }}>
              <Skeleton width={16} height={16} style={{ borderRadius: 4, flexShrink: 0 }} />
              <div className="col" style={{ gap: 5, flex: 1 }}>
                <Skeleton height={12} width="55%" />
                <Skeleton height={10} width="75%" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="bb-card">
        <div className="col" style={{ gap: 20 }}>
          <div className="col" style={{ gap: 6 }}>
            <Skeleton height={22} width="35%" />
            <Skeleton height={13} width="60%" />
          </div>
          <div className="col" style={{ gap: 14 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="col" style={{ gap: 6 }}>
                <Skeleton height={12} width={100} />
                <Skeleton height={42} style={{ maxWidth: 400, borderRadius: 12 }} />
              </div>
            ))}
          </div>
          <Skeleton height={42} width={160} style={{ borderRadius: 12 }} />
        </div>
      </div>
    </div>
  )
}
