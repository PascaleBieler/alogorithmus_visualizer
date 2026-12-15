import { createBrowserRouter } from 'react-router';
import { Layout } from '@/components/Layout';
import { RequireAuth } from '@/components/common';
import { AlgorithmDetailPage } from '@/pages/AlgorithmDetailPage';
import { AlgorithmsPage } from '@/pages/AlgorithmsPage';
import { AccountPage, LoginPage, RegisterPage } from '@/pages/AuthPages';
import { BenchmarkPage } from '@/pages/BenchmarkPage';
import { ComparePage } from '@/pages/ComparePage';
import { DatasetDetailPage } from '@/pages/DatasetDetailPage';
import { DatasetFormPage } from '@/pages/DatasetFormPage';
import { DatasetsPage } from '@/pages/DatasetsPage';
import { GraphPage } from '@/pages/GraphPage';
import { AboutPage, HomePage, NotFoundPage, SettingsPage } from '@/pages/InfoPages';
import { PathfindingPage } from '@/pages/PathfindingPage';
import { PresetsPage } from '@/pages/PresetsPage';
import { RunsPage } from '@/pages/RunsPage';
import { SearchingPage } from '@/pages/SearchingPage';
import { SortingPage } from '@/pages/SortingPage';
import { TreePage } from '@/pages/TreePage';

export const routes = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'sorting', element: <SortingPage /> },
      { path: 'searching', element: <SearchingPage /> },
      { path: 'pathfinding', element: <PathfindingPage /> },
      { path: 'graphs', element: <GraphPage /> },
      { path: 'trees', element: <TreePage /> },
      { path: 'compare', element: <ComparePage /> },
      { path: 'benchmark', element: <BenchmarkPage /> },
      { path: 'algorithms', element: <AlgorithmsPage /> },
      { path: 'algorithms/:id', element: <AlgorithmDetailPage /> },
      { path: 'datasets', element: <DatasetsPage /> },
      { path: 'datasets/new', element: <RequireAuth><DatasetFormPage /></RequireAuth> },
      { path: 'datasets/:id', element: <DatasetDetailPage /> },
      { path: 'datasets/:id/edit', element: <RequireAuth><DatasetFormPage /></RequireAuth> },
      { path: 'runs', element: <RequireAuth><RunsPage /></RequireAuth> },
      { path: 'presets', element: <PresetsPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'account', element: <RequireAuth><AccountPage /></RequireAuth> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
