import type { VehicleDetail } from "@/lib/db/models";

// links to the car's repair report, window sticker and video, when set;
// the history report has its own badge or button
export function VehicleDocuments({
  vehicle,
  linkClass,
}: {
  vehicle: VehicleDetail;
  linkClass: string;
}) {
  const links = [
    ["View the repair report", vehicle.repairReportUrl],
    ["View the window sticker", vehicle.windowStickerUrl],
    ["Watch the video", vehicle.videoUrl],
  ].filter((link): link is [string, string] =>
    Boolean(link[1]?.startsWith("https://")),
  );
  if (links.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {links.map(([label, href]) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          {label}
        </a>
      ))}
    </div>
  );
}
