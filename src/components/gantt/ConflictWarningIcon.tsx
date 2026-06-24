type Props = {
  x: number
  y: number
  messages: string[]
}

export function ConflictWarningIcon({ x, y, messages }: Props) {
  if (messages.length === 0) return null

  return (
    <foreignObject
      x={x - 10}
      y={y - 14}
      width={28}
      height={28}
      className="overflow-visible"
    >
      <div className="group relative flex h-full w-full cursor-default items-center justify-center">
        <span className="text-sm leading-none text-[#b91c1c]" aria-hidden>
          ⚠
        </span>
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 hidden w-max max-w-[280px] -translate-x-1/2 rounded-md border border-[#ff3d3d] bg-[#1a1f2e] px-2.5 py-1.5 text-left text-[11px] leading-snug text-white shadow-lg group-hover:block"
        >
          {messages.map((msg, i) => (
            <p key={i} className={i > 0 ? 'mt-1 border-t border-white/10 pt-1' : undefined}>
              {msg}
            </p>
          ))}
        </div>
      </div>
    </foreignObject>
  )
}
