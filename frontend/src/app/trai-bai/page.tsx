import type { Metadata } from "next";
import { ReadingSession } from "@/features/reading/reading-session";

export const metadata: Metadata = {
  title: "Trải bài Tarot",
};

export default function ReadingPage() {
  const remoteFollowUpAvailable = Boolean(process.env.GEMINI_API_KEY?.trim());
  return <ReadingSession remoteFollowUpAvailable={remoteFollowUpAvailable} />;
}
