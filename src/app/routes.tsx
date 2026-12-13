import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useOutletContext } from 'react-router-dom';
import { AppShell } from './AppShell';
import { DashboardPreview } from '../features/foundation/DashboardPreview';
import { DesignSystemPreview } from '../features/foundation/DesignSystemPreview';
import { FoundationPage } from '../features/foundation/FoundationPage';
import { LoginPage } from '../features/foundation/LoginPage';
import { ProfileChooser } from '../features/foundation/ProfileChooser';
import { RequireAuth, RequireProfile } from '../features/auth/RequireAuth';
import { useQuery } from '@tanstack/react-query';
import { readWorkouts, workoutKey, readArchive, archiveKey } from '../features/programs/localProgramArchive';
import { runtimeConfig } from '../data/supabase/client';
import type { ShellContext } from './shellContext';

const TrainingPage = lazy(()=>import('../features/training/TrainingPage').then(module=>({default:module.TrainingPage})));
const BodyProgress = lazy(()=>import('../features/training/BodyProgress').then(module=>({default:module.BodyProgress})));
const LocalProgramsPage = lazy(()=>import('../features/programs/LocalProgramsPage').then(module=>({default:module.LocalProgramsPage})));
const ProfilePage = lazy(()=>import('../features/foundation/ProfilePage').then(module=>({default:module.ProfilePage})));

function ShellContextOutlet() {
  const shellContext = useOutletContext<ShellContext>();
  return <Outlet context={shellContext} />;
}

function ProgramsRoute() {
  const { activeProfile } = useOutletContext<ShellContext>();
  if (activeProfile) {
    return <LocalProgramsPage key={activeProfile.id} profileId={activeProfile.id} profileName={activeProfile.displayName} />;
  }
  return <FoundationPage section="برنامه‌ها" />;
}

// Begin IndexedDB / network reads in parallel with the workout chunk.
function WorkoutRoute({profileId}:{profileId:string}) {
  useQuery({queryKey:workoutKey(profileId),queryFn:()=>readWorkouts(profileId)});
  useQuery({queryKey:archiveKey(profileId),queryFn:()=>readArchive(profileId)});
  return <Suspense fallback={<p role="status">آماده‌سازی جلسه…</p>}>
    <TrainingPage key={profileId} profileId={profileId}/>
  </Suspense>;
}

function TrainingRoute({ kind }: { kind: 'workout' | 'body' }) {
  const { activeProfile } = useOutletContext<ShellContext>();
  if (activeProfile) {
    return kind === 'workout'
      ? <WorkoutRoute key={activeProfile.id} profileId={activeProfile.id} />
      : <BodyProgress key={activeProfile.id} profileId={activeProfile.id} />;
  }
  return <FoundationPage section={kind === 'workout' ? 'تمرین' : 'پیشرفت و سابقه'} />;
}

function NotFoundPage() {
  return <section className="foundation-content"><h1>صفحه پیدا نشد</h1></section>;
}

export function AppRoutes() {
  return <Suspense fallback={<p role="status" className="pulse-pending">در حال باز کردن صفحه…</p>}><Routes><Route element={<AppShell />}>
    <Route path="login" element={runtimeConfig.guestMode ? <Navigate to="/" replace /> : <LoginPage />} />
    <Route element={runtimeConfig.guestMode ? <ShellContextOutlet /> : <RequireAuth />}>
      <Route index element={<ProfileChooser />} />
      <Route element={<RequireProfile />}>
        <Route path="dashboard/:profileId?" element={<DashboardPreview />} />
        <Route path="programs" element={<ProgramsRoute />} />
        <Route path="workout" element={<TrainingRoute kind="workout" />} />
        <Route path="progress" element={<TrainingRoute kind="body" />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
    </Route>
    {import.meta.env.DEV && <Route path="__design-system" element={<DesignSystemPreview />} />}
    <Route path="*" element={<NotFoundPage />} />
  </Route></Routes></Suspense>;
}
