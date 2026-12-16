import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { PrintSheet } from "./print-sheet";

export default function PrintPage({ params }: PageProps<"/admin/events/[id]/print">) {
  return (
    <Suspense fallback={<Loading />}>
      {params.then(({ id }) => (
        <PrintSheet eventId={id} />
      ))}
    </Suspense>
  );
}
