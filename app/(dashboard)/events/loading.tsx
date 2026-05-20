import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="bb-grid-aside-r" style={{ gap: 18 }}>
      <div className="col" style={{ gap: 18 }}>
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <Skeleton height={40} style={{ flex: 1, maxWidth: 400, borderRadius: 12 }} />
          <Skeleton height={40} width={160} style={{ borderRadius: 12 }} />
          <Skeleton height={40} width={130} style={{ borderRadius: 12 }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bb-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Skeleton height={6} style={{ borderRadius: 4, marginBottom: 2 }} />
              <Skeleton height={16} width="70%" />
              <div className="row" style={{ gap: 16 }}>
                <Skeleton height={12} width={60} />
                <Skeleton height={12} width={60} />
              </div>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <Skeleton height={24} width={70} style={{ borderRadius: 20 }} />
                <Skeleton height={24} width={44} style={{ borderRadius: 12 }} />
              </div>
              <Skeleton height={32} style={{ borderRadius: 10, marginTop: 'auto' }} />
            </div>
          ))}
        </div>
      </div>
      <div className="col bb-list-aside" style={{ gap: 14 }}>
        <div className="bb-card">
          <div className="card-h"><Skeleton height={15} width={120} /></div>
          <div className="col" style={{ gap: 10 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} height={14} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
