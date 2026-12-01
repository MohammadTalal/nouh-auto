// Browser only: uploads one of a dealer's own background videos.
import { browserClient } from "@/lib/supabase/browser";
import { dealerVideoPath, VIDEO_TYPES, videoProblem } from "./video-rules";

// stores the video and returns its path; throws when it cannot
export async function uploadDealerVideo(
  dealerId: string,
  file: File,
): Promise<string> {
  const problem = videoProblem(file);
  if (problem) throw new Error(problem);
  const path = dealerVideoPath(dealerId, VIDEO_TYPES[file.type]);
  const { error } = await browserClient()
    .storage.from("dealer-videos")
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return path;
}
