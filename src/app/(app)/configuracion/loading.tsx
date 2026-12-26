import { Skeleton } from "@/components/ui/skeleton";

function Tarjeta({ campos }: { campos: number }) {
  return (
    <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      {Array.from({ length: campos }).map((_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-11 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export default function Cargando() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
      <Skeleton className="h-7 w-40" />
      <Tarjeta campos={3} />
      <Tarjeta campos={5} />
      <Tarjeta campos={6} />
    </div>
  );
}
