import { Compass } from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import { buttonStyles } from '@/components/ui/button';

export default function NotFound() {
  return (
    <EmptyState
      icon={<Compass aria-hidden="true" className="size-7" />}
      title="Page not found"
      description="The page you are looking for does not exist or has moved."
      action={
        <Link href="/" className={buttonStyles({ variant: 'primary' })}>
          Back to home
        </Link>
      }
    />
  );
}
