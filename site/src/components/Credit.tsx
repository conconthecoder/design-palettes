type CreditProps = {
  by: string
  byUrl: string
  className?: string
}

export function Credit({ by, byUrl, className }: CreditProps) {
  if (!by) return null
  return (
    <p className={className ?? "credit"}>
      by{" "}
      {byUrl ? (
        <a href={byUrl} target="_blank" rel="noreferrer">
          {by}
        </a>
      ) : (
        by
      )}
    </p>
  )
}
