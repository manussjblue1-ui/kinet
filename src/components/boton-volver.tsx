import Link from "next/link";

export function BotonVolver({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Volver"
      className="mb-2 -ml-2 inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-sm font-medium text-texto-secundario hover:bg-slate-100 hover:text-marino"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
      Volver
    </Link>
  );
}
