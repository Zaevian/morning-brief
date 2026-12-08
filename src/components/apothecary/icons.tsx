export function OrganismIcon({ group, className }: { group: string | null; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths(group)}
    </svg>
  );
}

function paths(group: string | null) {
  switch (group) {
    case "mushroom":
      return (
        <>
          <path d="M5 17c1.4-7 5.4-11 11-11s9.6 4 11 11H5z" />
          <path d="M16 17v8M12.5 25h7" />
        </>
      );
    case "tree":
      return (
        <>
          <path d="M16 28V14" />
          <path d="M16 18c-6 0-9-4-9-8 4 0 7 2 9 5 2-3 5-5 9-5 0 4-3 8-9 8z" />
        </>
      );
    case "flowering_plant":
      return (
        <>
          <path d="M16 28V15" />
          <circle cx="16" cy="10" r="2.2" />
          <path d="M16 12c-4-1-6-4-6-7 4 1 6 3 6 7zM16 12c4-1 6-4 6-7-4 1-6 3-6 7z" />
        </>
      );
    case "vine":
      return <path d="M8 28c2-6 2-8 6-10s4-6 2-10M14 18c4 1 6 1 8-2M12 23c3 1 5 1 7-1" />;
    case "general_plant":
    case "fern":
      return <path d="M16 28V6M16 10c4 2 7 2 9 0M16 16c-5 2-8 2-10 0M16 22c4 2 7 2 9 0" />;
    case "moss":
    case "lichen":
      return (
        <>
          <path d="M6 22c2-6 4-8 10-8s8 2 10 8" />
          <path d="M10 22c1-3 2-4 6-4s5 1 6 4" />
        </>
      );
    case "butterfly_moth":
      return (
        <>
          <path d="M16 12v12" />
          <path d="M16 16c-2-6-8-8-10-4s2 8 10 6M16 16c2-6 8-8 10-4s-2 8-10 6" />
        </>
      );
    case "beetle":
    case "other_insect":
      return (
        <>
          <ellipse cx="16" cy="18" rx="6" ry="7" />
          <circle cx="16" cy="9" r="3" />
          <path d="M10 16H6M22 16h4M12 25l-3 3M20 25l3 3" />
        </>
      );
    case "spider":
    case "other_arachnid":
      return (
        <>
          <circle cx="16" cy="17" r="4" />
          <path d="M12 15 6 10M12 18 5 18M12 20 7 25M20 15l6-5M20 18h7M20 20l5 5" />
        </>
      );
    case "bird":
      return <path d="M6 18c6-1 8-6 10-8 0 4 2 6 8 6-4 1-6 4-6 8-4-2-8-2-12-6z" />;
    case "mammal":
      return (
        <>
          <ellipse cx="12" cy="18" rx="4" ry="5" />
          <ellipse cx="20" cy="18" rx="4" ry="5" />
          <circle cx="12" cy="18" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="20" cy="18" r="1.4" fill="currentColor" stroke="none" />
        </>
      );
    case "fish":
      return <path d="M4 16c6-6 12-6 18-2 2 2 4 2 6 0-2 2-4 4-6 4-6 2-12 2-18-2z" />;
    case "reptile":
      return <path d="M4 22c4-2 6-6 8-6s2 4 4 4 2-6 6-8c2-1 4-1 6 1" />;
    case "amphibian":
      return (
        <>
          <ellipse cx="16" cy="20" rx="8" ry="5" />
          <circle cx="11" cy="12" r="3" />
          <circle cx="21" cy="12" r="3" />
        </>
      );
    case "mollusc":
      return <path d="M8 22c0-8 4-14 8-14s8 6 8 14H8zM16 8v14" />;
    default:
      return <circle cx="16" cy="16" r="7" />;
  }
}

export function CornerFiligree() {
  return (
    <svg viewBox="0 0 72 72" aria-hidden="true">
      <path d="M8 64C16 40 14 22 30 8" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M12 56c8-3 14-3 20-1-8 1-13 5-15 12" fill="currentColor" />
      <path d="M18 44c6-1 11 1 15 5-6 0-10 2-12 7" fill="currentColor" opacity="0.8" />
      <path d="M24 32c5 0 8 2 10 6-4 0-7 2-8 5" fill="currentColor" opacity="0.65" />
      <circle cx="32" cy="16" r="1.7" fill="currentColor" />
    </svg>
  );
}
