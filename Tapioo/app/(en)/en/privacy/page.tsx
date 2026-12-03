import PolicyPage from '@/components/PolicyPage';
import { getDict } from '@/lib/dict';
import { pageMetadata } from '@/lib/site';

// Support contacts come from the platform; refresh at most once a minute.
export const revalidate = 60;

export const metadata = pageMetadata('en', '/privacy', getDict('en').policies.privacy.title);

export default function Page() {
  return <PolicyPage lang="en" kind="privacy" />;
}
