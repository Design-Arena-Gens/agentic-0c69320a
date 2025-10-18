import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MailMind AI',
  description: 'Intelligent email assistant for scheduling insights',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="container header-inner">
            <a className="brand" href="/">📬 MailMind AI</a>
            <nav className="nav">
              <a href="/architecture">Architecture</a>
              <a href="/">Demo</a>
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="site-footer">
          <div className="container">
            <span>© {new Date().getFullYear()} MailMind AI</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
