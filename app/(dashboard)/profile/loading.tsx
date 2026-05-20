import { Skeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <div className="col" style={{ gap: 18 }}>
        {/* Profile card */}
        <div className="bb-card">
          <div className="row" style={{ gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <Skeleton width={96} height={96} style={{ borderRadius: '50%', flexShrink: 0 }} />
            <div className="col" style={{ gap: 10, flex: 1 }}>
              <Skeleton height={22} width="40%" />
              <Skeleton height={13} width={200} />
              <div className="row" style={{ gap: 10 }}>
                <Skeleton height={24} width={90} style={{ borderRadius: 20 }} />
                <Skeleton height={24} width={70} style={{ borderRadius: 20 }} />
              </div>
            </div>
          </div>
        </div>

        {/* Details card */}
        <div className="bb-card">
          <div className="card-h"><Skeleton height={15} width={130} /></div>
          <div className="col" style={{ gap: 12 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="row" style={{ justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <Skeleton height={13} width={80} />
                <Skeleton height={13} width={120} />
              </div>
            ))}
          </div>
        </div>

        {/* Login history */}
        <div className="bb-card flush">
          <div className="card-h" style={{ padding: '20px 22px 0' }}>
            <Skeleton height={15} width={120} />
          </div>
          <table className="bb-table">
            <thead>
              <tr>
                {Array.from({ length: 4 }).map((_, i) => (
                  <th key={i}><Skeleton height={11} width="60%" /></th>
                ))}
              </tr>
            </thead>
            <TableSkeleton rows={5} cols={4} />
          </table>
        </div>
      </div>

      {/* Right panel */}
      <div className="col" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><Skeleton height={15} width={100} /></div>
          <div className="col" style={{ gap: 10 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} height={14} />
            ))}
          </div>
        </div>
        <div className="bb-card">
          <div className="card-h"><Skeleton height={15} width={100} /></div>
          <div className="col" style={{ gap: 10 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} height={20} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
