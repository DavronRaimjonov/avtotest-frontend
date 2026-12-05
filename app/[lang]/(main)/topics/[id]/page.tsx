import { Suspense } from "react";
import { TopicView } from "@/components/topics/topic-view";

// Ma'lumot brauzerda olinadi (useParams — Suspense ichida). Metadata — topics/layout.tsx da
export default function TopicPage() {
  return (
    <Suspense>
      <TopicView />
    </Suspense>
  );
}
