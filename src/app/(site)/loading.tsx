import { HeroSkeleton, SectionSkeleton } from "~/components/home/skeletons";

/** Shown while the home page is generated on demand (e.g. navigating back from another route). */
export default function Loading() {
  return (
    <main id="main">
      <HeroSkeleton />
      <SectionSkeleton />
    </main>
  );
}
