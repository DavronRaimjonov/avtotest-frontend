import { Suspense } from "react";
import { VideoView } from "@/components/videos/video-view";

// Ma'lumot brauzerda olinadi (useParams — Suspense ichida). Metadata — videos/layout.tsx da
export default function VideoPage() {
  return (
    <Suspense>
      <VideoView />
    </Suspense>
  );
}
