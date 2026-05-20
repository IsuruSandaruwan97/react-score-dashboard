interface SkeletonProps {
  width?: number | string
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

export function Skeleton({ width, height, className, style }: SkeletonProps) {
  return (
    <div
      className={`skel${className ? ` ${className}` : ''}`}
      style={{ width, height: height ?? 20, ...style }}
    />
  )
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <tbody>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j}><Skeleton height={16} /></td>
          ))}
        </tr>
      ))}
    </tbody>
  )
}

export function StatSkeleton() {
  return (
    <div className="stat-grid">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="stat">
          <Skeleton height={12} width="60%" style={{ marginBottom: 10 }} />
          <Skeleton height={36} width="40%" />
        </div>
      ))}
    </div>
  )
}
