import { Button } from "@/components/ui/button";

type Props = {
  name: string;
  isPublished: boolean;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: number) => Promise<void>;
  onPublish: (isPublished: boolean) => Promise<void>;
  onDelete: () => Promise<void>;
};

// order, hide and delete buttons for a review or team member; each is a small form
export function RowButtons({
  name,
  isPublished,
  isFirst,
  isLast,
  onMove,
  onPublish,
  onDelete,
}: Props) {
  const button = (
    label: string,
    action: () => Promise<void>,
    disabled = false,
    variant: "outline" | "destructive" = "outline",
  ) => (
    <form action={action}>
      <Button
        type="submit"
        variant={variant}
        className="h-11 px-3"
        disabled={disabled}
        aria-label={`${label} ${name}`}
      >
        {label}
      </Button>
    </form>
  );

  return (
    <div className="flex flex-wrap gap-2">
      {button("Move up", onMove.bind(null, -1), isFirst)}
      {button("Move down", onMove.bind(null, 1), isLast)}
      {button(
        isPublished ? "Hide" : "Show",
        onPublish.bind(null, !isPublished),
      )}
      {button("Delete", onDelete, false, "destructive")}
    </div>
  );
}
