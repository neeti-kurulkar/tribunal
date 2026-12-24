import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'The Tribunal',
  description: 'Four advocates and three judges examine whether Jon Snow was justified. The final judgment is yours.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
