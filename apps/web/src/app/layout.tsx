import type { Metadata } from 'next';
import './globals.css';
import { CommandShell } from '@/components/workspace/command-shell';

export const metadata: Metadata = {
  title: 'Agency Brain AI // Technical Matrix & RAG Knowledge Workspace',
  description:
    'Enterprise-grade RAG knowledge workspace for digital and operational agencies — Neo-Brutalist Bento Command Shell.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        <CommandShell>{children}</CommandShell>
      </body>
    </html>
  );
}
