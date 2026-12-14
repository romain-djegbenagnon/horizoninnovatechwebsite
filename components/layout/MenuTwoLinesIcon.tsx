/**
 * Icône de menu à deux traits parallèles.
 * À l'ouverture, les deux traits pivotent pour former une croix.
 */
export function MenuTwoLinesIcon({
  open = false,
  className = "",
}: {
  open?: boolean;
  className?: string;
}) {
  return (
    <span className={`relative block h-6 w-6 ${className}`} aria-hidden>
      <span
        className={`absolute left-0 h-[2.5px] w-full rounded-full bg-current transition-all duration-300 ${
          open ? "top-[11px] -translate-y-1/2 rotate-45" : "top-[7px]"
        }`}
      />
      <span
        className={`absolute left-0 h-[2.5px] w-full rounded-full bg-current transition-all duration-300 ${
          open ? "top-[11px] -translate-y-1/2 -rotate-45" : "top-[15px]"
        }`}
      />
    </span>
  );
}
