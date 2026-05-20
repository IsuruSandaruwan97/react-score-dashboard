import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="bb-grid-aside-l wide-aside">
      {/* Step sidebar */}
      <div className="bb-card tight" style={{ padding: 10, height: 'fit-content' }}>
        <div className="col" style={{ gap: 4 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 11 }}>
              <Skeleton width={28} height={28} style={{ borderRadius: '50%', flexShrink: 0 }} />
              <div className="col" style={{ gap: 6, flex: 1 }}>
                <Skeleton height={12} width="60%" />
                <Skeleton height={10} width="80%" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Form content */}
      <div className="bb-card">
        <div className="col" style={{ gap: 20 }}>
          <div className="col" style={{ gap: 6 }}>
            <Skeleton height={22} width="40%" />
            <Skeleton height={13} width="65%" />
          </div>
          <div className="col" style={{ gap: 16 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="col" style={{ gap: 6 }}>
                <Skeleton height={12} width={100} />
                <Skeleton height={42} style={{ borderRadius: 12 }} />
              </div>
            ))}
            <div className="col" style={{ gap: 6 }}>
              <Skeleton height={12} width={100} />
              <Skeleton height={80} style={{ borderRadius: 12 }} />
            </div>
          </div>
          <div className="col" style={{ gap: 8 }}>
            <Skeleton height={12} width={120} />
            <div className="row" style={{ gap: 10 }}>
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} width={32} height={32} style={{ borderRadius: '50%' }} />
              ))}
            </div>
          </div>
          <div className="row" style={{ gap: 10, marginTop: 8 }}>
            <Skeleton height={42} width={130} style={{ borderRadius: 12 }} />
          </div>
        </div>
      </div>
    </div>
  )
}
