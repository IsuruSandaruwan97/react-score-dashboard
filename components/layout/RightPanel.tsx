import React from 'react'

interface RightPanelProps {
  children?: React.ReactNode
}

export function RightPanel({ children }: RightPanelProps) {
  return (
    <aside className="bb-rail">
      {children}
    </aside>
  )
}
