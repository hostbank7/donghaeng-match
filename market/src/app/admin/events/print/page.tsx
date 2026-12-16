"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { PrintSheet } from "./print-sheet";

function WithId() {
  const id = useSearchParams().get("id") ?? "";
  return <PrintSheet eventId={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <WithId />
    </Suspense>
  );
}
