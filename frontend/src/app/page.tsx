import { ReadingSession } from "@/features/reading/reading-session";

export default function HomePage() {
  const remoteFollowUpAvailable = Boolean(process.env.GEMINI_API_KEY?.trim());
  return <ReadingSession remoteFollowUpAvailable={remoteFollowUpAvailable} />;
}
