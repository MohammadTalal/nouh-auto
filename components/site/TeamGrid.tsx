import type { TeamMember } from "@/lib/db/content";
import { telHref } from "@/lib/inventory/format";

export function TeamGrid({ members }: { members: TeamMember[] }) {
  if (members.length === 0) {
    return (
      <p className="text-muted-foreground">Our team page is coming soon.</p>
    );
  }

  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {members.map((member) => (
        <li key={member.id} className="flex flex-col gap-2">
          {member.photoUrl ? (
            <img
              src={member.photoUrl}
              alt={member.name}
              width={480}
              height={480}
              loading="lazy"
              className="aspect-square w-full rounded-lg object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="flex aspect-square w-full items-center justify-center rounded-lg bg-muted text-4xl font-semibold text-muted-foreground"
            >
              {member.name.charAt(0)}
            </span>
          )}
          <p className="text-lg font-semibold">{member.name}</p>
          {member.title && (
            <p className="text-sm text-muted-foreground">{member.title}</p>
          )}
          {member.phone && (
            <a href={telHref(member.phone)} className="text-sm underline">
              {member.phone}
            </a>
          )}
          {member.email && (
            <a
              href={`mailto:${member.email}`}
              className="text-sm break-all underline"
            >
              {member.email}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
