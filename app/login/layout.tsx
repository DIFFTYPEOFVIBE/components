import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In | GlobalTaxNexus',
  description: 'Sign in to your GlobalTaxNexus compliance dashboard.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/login',
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

