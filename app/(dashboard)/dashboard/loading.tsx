import { StatSkeleton, Skeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="col" style={{ gap: 18 }}>
      <StatSkeleton />
      <div className="bb-grid-2col">
        <div className="col" style={{ gap: 18 }}>
          <div className="bb-card flush">
            <div className="card-h" style={{ padding: '20px 22px 0' }}>
              <Skeleton height={15} width={130} />
            </div>
            <div style={{ padding: '14px 22px 18px' }}>
              <table className="bb-table">
                <thead>
                  <tr>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <th key={i}><Skeleton height={11} width="60%" /></th>
                    ))}
                  </tr>
                </thead>
                <TableSkeleton rows={4} cols={5} />
              </table>
            </div>
          </div>
          <div className="bb-card">
            <div className="card-h">
              <Skeleton height={15} width={130} />
            </div>
            <div className="col" style={{ gap: 12 }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} height={13} />
              ))}
            </div>
          </div>
        </div>
        <div className="bb-card">
          <div className="card-h">
            <Skeleton height={15} width={100} />
          </div>
          <div className="col" style={{ gap: 8, marginTop: 8 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} height={40} style={{ borderRadius: 10 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
