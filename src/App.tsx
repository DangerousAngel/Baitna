import { useCallback, useEffect, useState } from 'react';
import { GameView } from '@/components/GameView';
import { HomeLobby } from '@/components/HomeLobby';
import { LoadingScreen } from '@/components/LoadingScreen';
import { fetchSpawn } from '@/game/persistence/playerPersistence';
import type { SpawnPose } from '@/game/character/characterState';
import type { HomeSession } from '@/game/residents';
import { adminHomeServer } from '@/services/homeServer';
import { clearPendingGuestConnection } from '@/services/homeService';
import { getOrCreatePlayerId } from '@/services/playerService';

export default function App() {
  const [playerId] = useState(getOrCreatePlayerId);
  const [session, setSession] = useState<HomeSession | null>(null);
  const [spawn, setSpawn] = useState<SpawnPose | null>(null);
  const [lobbyNotice, setLobbyNotice] = useState<string | null>(null);

  useEffect(() => {
    const handleUnload = () => {
      adminHomeServer.stop();
      clearPendingGuestConnection();
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    fetchSpawn(playerId).then((pose) => {
      if (!cancelled) setSpawn(pose);
    });
    return () => {
      cancelled = true;
    };
  }, [playerId, session]);

  const leaveHome = useCallback((notice?: string) => {
    adminHomeServer.stop();
    clearPendingGuestConnection();
    setSpawn(null);
    setSession(null);
    setLobbyNotice(notice ?? null);
  }, []);

  if (!session) {
    return (
      <HomeLobby
        playerId={playerId}
        notice={lobbyNotice}
        onEnterHome={(nextSession) => {
          setLobbyNotice(null);
          setSession(nextSession);
        }}
      />
    );
  }

  if (!spawn) return <LoadingScreen />;

  return (
    <GameView
      session={session}
      spawn={spawn}
      onLeaveHome={leaveHome}
    />
  );
}
