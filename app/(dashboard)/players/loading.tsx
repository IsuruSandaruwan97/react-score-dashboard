import { Skeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <div className="col" style={{ gap: 18 }}>
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <Skeleton height={40} style={{ flex: 1, minWidth: 200, borderRadius: 12 }} />
          <Skeleton height={40} width={240} style={{ borderRadius: 12 }} />
          <Skeleton height={40} width={110} style={{ borderRadius: 12 }} />
          <Skeleton height={40} width={110} style={{ borderRadius: 12 }} />
        </div>
        <div className="bb-card flush">
          <table className="bb-table">
            <thead>
              <tr>
                {Array.from({ length: 8 }).map((_, i) => (
                  <th key={i}><Skeleton height={11} width="60%" /></th>
                ))}
              </tr>
            </thead>
            <TableSkeleton rows={8} cols={8} />
          </table>
        </div>
      </div>
      <div className="col bb-list-aside" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><Skeleton height={15} width={130} /></div>
          <div className="col" style={{ gap: 10 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={14} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
