import './globals.css';
import AskAdmin from './AskAdmin';

export const metadata = {
  title: '숭실 캠퍼스 실습',
  description: '숭실대 캠퍼스를 걸으며 캐릭터를 찾고, 미션에 답하고, 토론 쉼터에서 생각을 나눠요.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: '캠퍼스 실습', statusBarStyle: 'default' },
  icons: { icon: '/icon-192.png', apple: '/icon-192.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0a6cb0' };

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>{children}<AskAdmin /></body>
    </html>
  );
}
