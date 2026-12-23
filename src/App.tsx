import { createBrowserRouter, Link, Navigate } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { ErrorFallback } from '@/components/error/ErrorFallback';
import { Layout } from '@/components/layout/Layout';
import { catalogueRoute } from '@/pages/Catalogue';

const cataloguePages = [
  {
    path: '/compare',
    label: 'Compare',
    lazy: async () => ({ Component: (await import('@/pages/ComparePage')).ComparePage }),
  },
  {
    path: '/compose',
    label: 'Compose',
    lazy: async () => ({ Component: (await import('@/pages/ComposePage')).ComposePage }),
  },
];

const router = createBrowserRouter([
  {
    element: <Layout pages={cataloguePages} />,
    ErrorBoundary: ErrorFallback,
    children: [
      {
        ...catalogueRoute,
        children: [{ index: true, element: <Navigate to="/compare" replace /> }, ...cataloguePages],
      },
      {
        path: '*',
        element: (
          <div className="m-auto text-center space-y-4">
            <h1 className="text-2xl font-semibold">Page not found</h1>
            <Link className="underline" to="/">
              Go Home
            </Link>
          </div>
        ),
      },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} onError={(error) => console.error(error)} />;
}

export default App;
