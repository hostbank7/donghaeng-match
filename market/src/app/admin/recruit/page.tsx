import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { RecruitGenerator } from "./recruit-generator";

export default function RecruitPage() {
  return (
    <Suspense fallback={<Loading />}>
      <RecruitGenerator />
    </Suspense>
  );
}
