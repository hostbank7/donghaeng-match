import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { NoticesManager } from "./notices-manager";

export default function AdminNoticesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NoticesManager />
    </Suspense>
  );
}
