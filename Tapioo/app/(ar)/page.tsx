import HomePage from '@/components/HomePage';

// Plans, contacts and the banner come from the platform; refresh them at most once a minute.
export const revalidate = 60;

export default function Page() {
  return <HomePage lang="ar" />;
}
