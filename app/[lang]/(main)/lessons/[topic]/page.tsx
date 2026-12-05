import { Suspense } from "react";
import { Lessons } from "@/components/lessons";

// /lessons/<mavzu> — darslik shu bob tanlangan holda (useParams — Suspense ichida). Metadata — lessons/layout.tsx da
export default function LessonPage() {
  return (
    <Suspense>
      <Lessons />
    </Suspense>
  );
}
