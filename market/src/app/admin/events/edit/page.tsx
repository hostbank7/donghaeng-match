"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { EditEvent } from "./edit-event";

function WithId() {
  const id = useSearchParams().get("id") ?? "";
  return <EditEvent eventId={id} />;
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <WithId />
    </Suspense>
  );
}
