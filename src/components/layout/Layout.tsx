import { Analytics } from '@vercel/analytics/react';
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { pageMetadata, pages } from '@/constants/pages';
import { cn } from '@/lib/utils';
import { Footer } from './Footer';
import { Logo } from './Logo';
import { SocialLinks } from './SocialLinks';
import { ThemeToggle } from './ThemeToggle';

export function Layout() {
  const { pathname } = useLocation();
  const { title, description, url, robots } = pageMetadata(pathname);

  // Keep the initial HTML tags in sync when switching pages without a reload.
  useEffect(() => {
    document.title = title;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    for (const [key, value] of Object.entries({ title, description, url, robots })) {
      const selector = `meta[name="${key}"], meta[property="og:${key}"], meta[name="twitter:${key}"]`;
      for (const tag of document.head.querySelectorAll<HTMLMetaElement>(selector)) {
        tag.content = value;
      }
    }
  }, [title, description, url, robots]);

  return (
    <div className="min-h-screen flex flex-col">
      <div className="container mx-auto px-4 py-4 flex-1 flex flex-col">
        <header className="w-full">
          <div className="mb-2 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
            <nav aria-label="Main" className="flex flex-wrap items-center gap-1">
              {pages.map(({ path, label }) => (
                <NavLink
                  key={path}
                  to={path}
                  className={({ isActive }) =>
                    cn(
                      'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent',
                    )
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center gap-4">
              <SocialLinks />
              <ThemeToggle />
            </div>
          </div>
          <div className="mb-4 flex flex-col items-center gap-3 text-center">
            <Logo />
            <p className="text-muted-foreground text-lg">Compare or compose invincible Beyblades</p>
          </div>
        </header>
        <main className="flex-1 flex flex-col mt-4">
          {robots !== 'noindex' && <h1 className="sr-only">{title}</h1>}
          <Outlet />
        </main>
      </div>
      <Footer />
      {import.meta.env.VITE_VERCEL_ENV === 'production' && pathname !== '/' && (
        <Analytics route={pathname} path={pathname} />
      )}
    </div>
  );
}
