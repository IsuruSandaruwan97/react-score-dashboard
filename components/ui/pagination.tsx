'use client'

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onChange: (page: number) => void
}

export function Pagination({ page, pageSize, total, onChange }: PaginationProps) {
  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 0

  if (totalPages <= 0) return null

  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  const pages: (number | '...')[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (page > 3) pages.push('...')
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i)
    if (page < totalPages - 2) pages.push('...')
    pages.push(totalPages)
  }

  return (
    <div className="pagination">
      <span>Showing {from}–{to} of {total.toLocaleString()} entries</span>
      <div className="pages">
        <button
          className={`page${page === 1 ? ' disabled' : ''}`}
          onClick={() => page > 1 && onChange(page - 1)}
          disabled={page === 1}
        >
          ‹
        </button>
        {pages.map((p, i) => (
          <button
            key={i}
            className={`page${p === page ? ' active' : ''}${p === '...' ? ' disabled' : ''}`}
            onClick={() => typeof p === 'number' && onChange(p)}
            disabled={p === '...'}
          >
            {p}
          </button>
        ))}
        <button
          className={`page${page === totalPages ? ' disabled' : ''}`}
          onClick={() => page < totalPages && onChange(page + 1)}
          disabled={page === totalPages}
        >
          ›
        </button>
      </div>
    </div>
  )
}
