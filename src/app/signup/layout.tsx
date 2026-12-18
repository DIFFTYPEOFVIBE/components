import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign Up | Churn Intercept',
  description: 'Create your Churn Intercept account and connect Stripe in 2 minutes.',
  alternates: {
    canonical: 'https://churnintercept.com/signup',
  },
};

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
