import type { Metadata } from 'next';
import './globals.css';
import { CommandShell } from '@/components/workspace/command-shell';

export const metadata: Metadata = {
  title: 'Agency Brain AI — Enterprise Knowledge & Intelligence Workspace',
  description:
    'Enterprise-grade AI-powered knowledge management and RAG workspace for digital and operational agencies.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased selection:bg-accent-soft selection:text-accent">
        <CommandShell>{children}</CommandShell>
      </body>
    </html>
  );
}
