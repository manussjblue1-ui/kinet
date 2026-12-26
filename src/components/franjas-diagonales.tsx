/** Motivo de marca: franjas diagonales amarillo/navy, usado como decoración recortada dentro de un contenedor con overflow-hidden. */
export function FranjasDiagonales({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 100" preserveAspectRatio="none" className={className} aria-hidden="true">
      <g transform="rotate(-22 100 50)">
        <rect x="20" y="-60" width="16" height="240" fill="#f5c542" />
        <rect x="55" y="-60" width="16" height="240" fill="#0f1f42" />
        <rect x="90" y="-60" width="16" height="240" fill="#f5c542" />
        <rect x="125" y="-60" width="12" height="240" fill="#0f1f42" />
      </g>
    </svg>
  );
}
