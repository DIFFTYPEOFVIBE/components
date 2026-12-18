import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In | Churn Intercept',
  description: 'Sign in to your Churn Intercept dashboard.',
  alternates: {
    canonical: 'https://churnintercept.com/login',
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
