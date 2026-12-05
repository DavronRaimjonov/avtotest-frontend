"use client";

import { useMemo } from "react";
import { useTopicsQuery } from "@/hooks/useQuery";
import { buildChapters } from "@/lib/lessons";

// YHQ darslik boblari (mavzular asosida, lib/lessons.ts)
export const useChapters = () => {
  const topics = useTopicsQuery();
  const chapters = useMemo(() => buildChapters(topics.data ?? []), [topics.data]);
  return { chapters, isPending: topics.isPending, isError: topics.isError, error: topics.error, refetch: topics.refetch };
};
