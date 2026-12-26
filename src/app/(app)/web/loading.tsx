import { Skeleton } from "@/components/ui/skeleton";

export default function Cargando() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
      <Skeleton className="h-[72px] rounded-2xl" />
      <Skeleton className="h-5 w-full" />
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-40 rounded-2xl" />
      ))}
    </div>
  );
}
