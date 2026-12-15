"use client";

import { SessionProvider } from "next-auth/react";
import { LikedTracksProvider } from "@/components/track/LikedTracksProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <LikedTracksProvider>{children}</LikedTracksProvider>
    </SessionProvider>
  );
}
