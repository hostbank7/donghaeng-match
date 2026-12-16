import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { EditEvent } from "./edit-event";

export default function EditEventPage({ params }: PageProps<"/admin/events/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      {params.then(({ id }) => (
        <EditEvent eventId={id} />
      ))}
    </Suspense>
  );
}
