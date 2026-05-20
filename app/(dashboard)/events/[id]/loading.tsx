import { Skeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="col" style={{ gap: 18 }}>
      {/* Event header */}
      <div className="bb-card">
        <div className="row" style={{ gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <Skeleton width={52} height={52} style={{ borderRadius: 14, flexShrink: 0 }} />
          <div className="col" style={{ gap: 10, flex: 1 }}>
            <Skeleton height={22} width="45%" />
            <Skeleton height={13} width="65%" />
            <div className="row" style={{ gap: 8 }}>
              <Skeleton height={24} width={72} style={{ borderRadius: 20 }} />
              <Skeleton height={24} width={80} style={{ borderRadius: 20 }} />
            </div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <Skeleton height={36} width={90} style={{ borderRadius: 10 }} />
            <Skeleton height={36} width={100} style={{ borderRadius: 10 }} />
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bb-card" style={{ padding: 16 }}>
            <Skeleton height={11} width="50%" style={{ marginBottom: 10 }} />
            <Skeleton height={28} width="40%" />
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="row" style={{ gap: 4 }}>
        {[100, 80, 80, 90].map((w, i) => (
          <Skeleton key={i} height={36} width={w} style={{ borderRadius: 10 }} />
        ))}
      </div>

      {/* Tab content */}
      <div className="bb-card">
        <div className="col" style={{ gap: 16 }}>
          <Skeleton height={15} width={140} />
          <table className="bb-table">
            <thead>
              <tr>
                {Array.from({ length: 4 }).map((_, i) => (
                  <th key={i}><Skeleton height={11} width="70%" /></th>
                ))}
              </tr>
            </thead>
            <TableSkeleton rows={4} cols={4} />
          </table>
        </div>
      </div>
    </div>
  )
}
