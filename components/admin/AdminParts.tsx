import {
  CircleCheck,
  CircleDollarSign,
  Clock,
  PencilLine,
  type LucideIcon,
} from "lucide-react";
import {
  SECTION_TONE,
  STATUS_LABEL,
  STATUS_TONE,
  tone,
  type AdminSection,
  type CarStatus,
  type ToneName,
} from "@/lib/admin/colours";
import { cn } from "@/lib/utils";

// an icon on a soft square in a section or status colour
export function ToneIcon({
  icon: Icon,
  colour,
  className,
}: {
  icon: LucideIcon;
  colour: ToneName;
  className?: string;
}) {
  const { text, soft } = tone(colour);
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg",
        soft,
        text,
        className,
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}

// the title of an admin page, with its section's icon and colour
export function PageTitle({
  icon,
  section,
  children,
  className,
}: {
  icon: LucideIcon;
  section: AdminSection;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h1
      className={cn(
        "flex min-w-0 items-center gap-3 text-xl font-semibold",
        className,
      )}
    >
      <ToneIcon icon={icon} colour={SECTION_TONE[section]} />
      <span className="min-w-0 break-words">{children}</span>
    </h1>
  );
}

// a list with nothing in it yet: an icon, a line, and what to do next
export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-8 text-center">
      <Icon aria-hidden className="size-8 text-muted-foreground" />
      <p className="font-medium">{title}</p>
      {children && (
        <div className="text-sm text-muted-foreground">{children}</div>
      )}
    </div>
  );
}

export const STATUS_ICON: Record<CarStatus, LucideIcon> = {
  draft: PencilLine,
  coming_soon: Clock,
  available: CircleCheck,
  sold: CircleDollarSign,
};

// a car's status: its colour, its icon and its label, never colour alone
export function AdminStatusBadge({ status }: { status: CarStatus }) {
  const Icon = STATUS_ICON[status];
  const { text, soft } = tone(STATUS_TONE[status]);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        soft,
        text,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {STATUS_LABEL[status]}
    </span>
  );
}
