import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { EventApply } from "./event-apply";

export default function EventPage({ params }: PageProps<"/events/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      {params.then(({ id }) => (
        <EventApply eventId={id} />
      ))}
    </Suspense>
  );
}
