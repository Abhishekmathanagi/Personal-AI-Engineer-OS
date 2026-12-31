"use client";

import { useEffect } from "react";

import { useMe, useUpdateMe } from "@/hooks/use-me";

/** On someone's first visit, saves the browser's timezone, so "today" means their today. */
export function TimezoneSync() {
  const { data: user } = useMe();
  const { mutate, isIdle } = useUpdateMe();
  const missing = user?.timezone === null;

  useEffect(() => {
    if (missing && isIdle) {
      mutate({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    }
  }, [missing, isIdle, mutate]);

  return null;
}
