type Props = {
  message: string | null
}

export function ConflictToast({ message }: Props) {
  if (!message) return null

  return (
    <div
      role="status"
      className="pointer-events-none fixed left-1/2 top-4 z-[100] max-w-lg -translate-x-1/2 rounded-md border border-[#ff3d3d] bg-[#1a1f2e] px-4 py-2.5 text-sm text-white shadow-lg"
    >
      {message}
    </div>
  )
}
