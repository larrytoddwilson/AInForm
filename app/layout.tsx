import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AInForm - AI-Powered Conversational Forms',
  description: 'Build intelligent conversational forms with RAG-powered responses',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
