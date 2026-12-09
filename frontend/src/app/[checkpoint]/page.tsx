import { notFound, redirect } from "next/navigation";
import { readingCheckpoint, readingPaths } from "@/features/reading/checkpoints";

export default async function CheckpointPage({ params }: {
  params: Promise<{ checkpoint: string }>;
}) {
  const step = readingCheckpoint(`/${(await params).checkpoint}`);
  if (!step || step === "entry") notFound();
  // A fresh document has no cards or conversation in memory.
  redirect(readingPaths.entry);
}
