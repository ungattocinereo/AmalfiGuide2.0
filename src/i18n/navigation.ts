import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

export { IntentLink as Link } from './intent-link';

export const { redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
