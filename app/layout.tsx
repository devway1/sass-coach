import './globals.css';
import type { Metadata } from 'next';
import { Cairo } from 'next/font/google';
import { ThemeProvider } from '@/components/shared/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/components/shared/auth-provider';
import { MaintenanceGate } from '@/components/shared/maintenance-gate';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-cairo',
  display: 'swap',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0a0d16' },
    { media: '(prefers-color-scheme: light)', color: '#faf7f2' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL('https://sass-coach.vercel.app'),
  title: {
    default: 'SASS-Coach | منصة التدريب الرياضي المتخصصة',
    template: '%s | SASS-Coach',
  },
  description: 'منصة التدريب الرياضي الاحترافية - أنظمة غذائية مخصصة وبرامج تدريبية متكاملة مع متابعة شخصية للوصول لأهدافك',
  keywords: ['تدريب رياضي', 'نظام غذائي', 'حرق دهون', 'بناء عضلات', 'كوتش رياضي', 'فيتنس'],
  authors: [{ name: 'SASS-Coach' }],
  creator: 'SASS-Coach',
  openGraph: {
    type: 'website',
    locale: 'ar_SA',
    url: 'https://sass-coach.com',
    title: 'SASS-Coach | منصة التدريب الرياضي المتخصصة',
    description: 'منصة التدريب الرياضي الاحترافية - أنظمة غذائية مخصصة وبرامج تدريبية متكاملة',
    siteName: 'SASS-Coach',
    images: ['/generated/arena-dark.webp'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SASS-Coach | منصة التدريب الرياضي المتخصصة',
    description: 'منصة التدريب الرياضي الاحترافية',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${cairo.variable} font-sans antialiased`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
        >
          <AuthProvider><MaintenanceGate>{children}</MaintenanceGate></AuthProvider>
          <Toaster position="top-center" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
