"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { EventApply } from "./event-apply";

function WithId() {
  const id = useSearchParams().get("id") ?? "";
  return <EventApply eventId={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <WithId />
    </Suspense>
  );
}
