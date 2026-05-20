import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div className="col" style={{ gap: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bb-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Skeleton height={5} style={{ borderRadius: 4, margin: '-4px -4px 0' }} />
            <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <div className="col" style={{ gap: 6, flex: 1 }}>
                <Skeleton height={15} width="70%" />
                <Skeleton height={11} width="45%" />
              </div>
              <Skeleton height={24} width={65} style={{ borderRadius: 20 }} />
            </div>
            <div className="col" style={{ gap: 6 }}>
              {Array.from({ length: 3 }).map((_, j) => (
                <Skeleton key={j} height={38} style={{ borderRadius: 9 }} />
              ))}
            </div>
            <Skeleton height={34} style={{ borderRadius: 10, marginTop: 'auto' }} />
          </div>
        ))}
      </div>
    </div>
  )
}
