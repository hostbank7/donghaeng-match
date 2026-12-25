import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { OpsBoard } from "./ops-board";

export default function EventOpsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <OpsBoard />
    </Suspense>
  );
}
