import { Skeleton } from "@/components/ui/skeleton";

export default function Cargando() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-6">
      <Skeleton className="h-7 w-32" />
      <div className="grid grid-cols-3 gap-2">
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
      <Skeleton className="h-48 rounded-xl" />
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
