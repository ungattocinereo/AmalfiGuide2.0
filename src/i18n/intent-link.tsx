"use client";

import { useState, type ComponentProps } from "react";
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

const { Link: LocaleLink } = createNavigation(routing);

/**
 * A link that loads the next page only when the guest is about to open it.
 *
 * Next.js normally prefetches every link that scrolls into view, in several
 * requests each. On the guide's long lists that was 60-70 requests per page
 * view, all billed by the host. Pointing at, touching or focusing the link
 * starts the prefetch instead, so opening a page still feels instant.
 */
export function IntentLink({ prefetch, onPointerEnter, onFocus, ...props }: ComponentProps<typeof LocaleLink>) {
  const [intent, setIntent] = useState(false);

  return (
    <LocaleLink
      {...props}
      prefetch={prefetch ?? (intent ? null : false)}
      onPointerEnter={(event) => {
        setIntent(true);
        onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        setIntent(true);
        onFocus?.(event);
      }}
    />
  );
}
