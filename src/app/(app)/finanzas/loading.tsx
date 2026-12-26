import { Skeleton } from "@/components/ui/skeleton";

export default function Cargando() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 pb-8 md:p-6">
      <Skeleton className="h-[72px] rounded-2xl" />

      <div className="space-y-3">
        <Skeleton className="h-[48px] rounded-xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      </div>

      <Skeleton className="h-[270px] rounded-xl" />

      <Skeleton className="h-[48px] rounded-xl" />

      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-11 rounded-lg" />
        <Skeleton className="h-11 rounded-lg" />
      </div>

      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
