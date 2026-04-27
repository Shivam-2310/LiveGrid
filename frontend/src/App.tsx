import { useUserStore } from '@/store/useUserStore';
import { useRealtimeGrid } from '@/hooks/useRealtimeGrid';
import { Grid } from '@/components/Grid';
import { Sidebar } from '@/components/Sidebar';
import { Toasts } from '@/components/Toasts';
import { UserSetup } from '@/components/UserSetup';

export default function App() {
  const user = useUserStore((s) => s.user);

  // Connect WS even before user picks a name so the grid renders empty/colored
  // immediately. Claims still require a user.
  useRealtimeGrid();

  if (!user) {
    return (
      <>
        <Toasts />
        <UserSetup />
      </>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden app-bg">
      <main className="relative flex-1">
        <Grid />
      </main>
      <Sidebar />
      <Toasts />
    </div>
  );
}
