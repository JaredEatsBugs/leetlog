import type { Metadata } from "next";
import { Suspense } from "react";
import { ProblemSkeleton, ProblemView } from "@/components/problem-view";

export const metadata: Metadata = { title: "Problem · LeetLog" };

export default function ProblemPage({ params }: PageProps<"/problems/[id]">) {
  // The id is only known at request time, so it is read under Suspense (Cache Components).
  return (
    <Suspense fallback={<ProblemSkeleton />}>
      {params.then(({ id }) => (
        <ProblemView id={id} />
      ))}
    </Suspense>
  );
}
