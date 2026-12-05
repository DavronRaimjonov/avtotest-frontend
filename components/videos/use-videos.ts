"use client";

import { useMemo } from "react";
import { useAccess } from "@/hooks/useAccess";
import { useStatsQuery, useTopicsQuery } from "@/hooks/useQuery";
import { buildVideoLessons, FREE_VIDEO_TOPIC } from "@/lib/videos";

// Darslar + har bir mavzu holati: ochiq/yopiq (tarifdagi "videos" yoki bepul namuna) va
// o'tilganmi (kirgan foydalanuvchida /me/stats dagi mavzu bo'yicha javoblar soni > 0)
export const useVideoLessons = () => {
  const topics = useTopicsQuery();
  const { data: stats } = useStatsQuery();
  const { has } = useAccess();
  const canWatch = has("videos");

  const lessons = useMemo(() => {
    const answered = new Map(stats?.topics.map((x) => [x.id, x.answered]) ?? []);
    return buildVideoLessons(topics.data ?? []).map((l) => {
      const items = l.topics.map((topic) => ({
        topic,
        open: canWatch || topic.slug === FREE_VIDEO_TOPIC,
        free: topic.slug === FREE_VIDEO_TOPIC,
        done: (answered.get(topic.id) ?? 0) > 0,
      }));
      return {
        ...l,
        items,
        done: items.filter((i) => i.done).length,
        locked: items.every((i) => !i.open),
      };
    });
  }, [topics.data, stats, canWatch]);

  return { lessons, canWatch, isPending: topics.isPending, isError: topics.isError, refetch: topics.refetch };
};

export type VideoLessonState = ReturnType<typeof useVideoLessons>["lessons"][number];
