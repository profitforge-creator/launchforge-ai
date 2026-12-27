import type { Metadata, Viewport } from 'next';
import { Toaster } from 'sonner';
import '@fontsource-variable/inter';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Apex',
  description: 'Life, habits, food and focus. One place.',
  applicationName: 'Apex',
  appleWebApp: { capable: true, title: 'Apex', statusBarStyle: 'black-translucent' },
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#070708',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="cave" suppressHydrationWarning>
      <head>
        {/* Applies the saved theme before first paint so the switch never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('apex-theme');if(t==='wayne'||t==='cave')document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body className="grain min-h-dvh">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            className: '!rounded-2xl !border-ink/10 !bg-surface/90 !text-ink !backdrop-blur-xl !font-sans !text-[13px] !shadow-[0_18px_40px_-20px_rgba(0,0,0,.35)]',
          }}
        />
      </body>
    </html>
  );
}
