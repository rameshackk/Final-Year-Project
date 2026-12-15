/** Two arrows trading places: the swap at the heart of the product. */
export function BrandMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#FACC15" />
      <path
        d="M11 15.5h14.5l-3.6-3.6M29 24.5H14.5l3.6 3.6"
        fill="none"
        stroke="#12142A"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
