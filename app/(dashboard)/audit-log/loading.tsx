import { Skeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="bb-grid-aside-r">
      <div className="col" style={{ gap: 18 }}>
        <div className="col" style={{ gap: 10 }}>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <Skeleton height={40} style={{ flex: 1, minWidth: 200, borderRadius: 12 }} />
            <Skeleton height={40} width={160} style={{ borderRadius: 12 }} />
            <Skeleton height={40} width={160} style={{ borderRadius: 12 }} />
          </div>
          <div className="row" style={{ gap: 10 }}>
            <Skeleton height={40} width={160} style={{ borderRadius: 12 }} />
            <Skeleton height={40} width={160} style={{ borderRadius: 12 }} />
          </div>
        </div>
        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                {Array.from({ length: 6 }).map((_, i) => (
                  <th key={i}><Skeleton height={11} width="60%" /></th>
                ))}
              </tr>
            </thead>
            <TableSkeleton rows={10} cols={6} />
          </table>
        </div>
      </div>
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><Skeleton height={15} width={140} /></div>
          <div className="col" style={{ gap: 8 }}>
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} height={14} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
