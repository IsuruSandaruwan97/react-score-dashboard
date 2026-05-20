import { Skeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 18 }}>
        <div className="row" style={{ gap: 12 }}>
          <Skeleton height={40} style={{ flex: 1, borderRadius: 12 }} />
          <Skeleton height={40} width={120} style={{ borderRadius: 12 }} />
        </div>
        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                {['Admin', 'Email', 'Status', 'Last Active', 'Joined', 'Actions'].map(h => (
                  <th key={h}><Skeleton height={11} width="60%" /></th>
                ))}
              </tr>
            </thead>
            <TableSkeleton rows={8} cols={6} />
          </table>
        </div>
      </div>
      <div className="col bb-list-aside" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><Skeleton height={15} width={120} /></div>
          <div className="col" style={{ gap: 10 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} height={14} />
            ))}
            <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="row" style={{ gap: 10 }}>
                <Skeleton width={28} height={28} style={{ borderRadius: '50%', flexShrink: 0 }} />
                <div className="col" style={{ gap: 5, flex: 1 }}>
                  <Skeleton height={12} width="70%" />
                  <Skeleton height={10} width="50%" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
