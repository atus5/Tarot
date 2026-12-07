import type { Metadata } from "next";
import { ReadingSession } from "@/features/reading/reading-session";

export const metadata: Metadata = {
  title: "Trải bài Tarot",
};

export default async function ReadingPage({
  searchParams,
}: {
  searchParams: Promise<{ "che-do"?: string | string[] }>;
}) {
  const automatic = (await searchParams)["che-do"] === "tong-quan";
  return <ReadingSession key={automatic ? "automatic" : "question"} automatic={automatic} />;
}
