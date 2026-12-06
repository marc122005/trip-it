import { Bone } from "~/components/home/skeletons";

/** Admin pages query Supabase on every request; show the page frame while they load. */
export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-8 border-b border-white/10 pb-6">
        <Bone className="h-12 w-56" />
        <Bone className="mt-4 h-4 w-80 max-w-full" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Bone key={i} className="h-20" />
        ))}
      </div>
    </div>
  );
}
