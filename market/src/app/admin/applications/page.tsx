import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { ApplicationsManager } from "./applications-manager";

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ApplicationsManager />
    </Suspense>
  );
}
