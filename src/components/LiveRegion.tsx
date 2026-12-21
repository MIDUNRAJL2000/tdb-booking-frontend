type LiveRegionProps = {
  message: string
}

export function LiveRegion({ message }: LiveRegionProps) {
  return (
    <output aria-live="polite" className="sr-only">
      {message}
    </output>
  )
}
