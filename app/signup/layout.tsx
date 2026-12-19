import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign Up | GlobalTaxNexus',
  description: 'Create your GlobalTaxNexus account and activate statutory threshold surveillance.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/signup',
  },
};

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

