import { redirect } from "next/navigation";
import { readingPaths } from "@/features/reading/checkpoints";

export default function ResultPage() {
  redirect(readingPaths.entry);
}
