import { Skeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="col" style={{ gap: 18 }}>
      {/* Header */}
      <div className="bb-card">
        <div className="row" style={{ gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="col" style={{ gap: 8, flex: 1 }}>
            <Skeleton height={20} width="35%" />
            <Skeleton height={13} width="55%" />
          </div>
          <div className="row" style={{ gap: 8 }}>
            <Skeleton height={36} width={130} style={{ borderRadius: 10 }} />
            <Skeleton height={36} width={100} style={{ borderRadius: 10 }} />
          </div>
        </div>
      </div>

      {/* Round tabs */}
      <div className="row" style={{ gap: 6 }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} height={36} width={110} style={{ borderRadius: 10 }} />
        ))}
      </div>

      {/* Score grid */}
      <div className="bb-card flush">
        <table className="bb-table">
          <thead>
            <tr>
              <th><Skeleton height={11} width={60} /></th>
              {Array.from({ length: 4 }).map((_, i) => (
                <th key={i}><Skeleton height={11} width={80} /></th>
              ))}
              <th><Skeleton height={11} width={50} /></th>
            </tr>
          </thead>
          <TableSkeleton rows={8} cols={6} />
        </table>
      </div>
    </div>
  )
}
