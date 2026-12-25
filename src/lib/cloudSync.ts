import { doc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import type { AppState } from '../types/budget';
import {
  getFirebaseDb,
  SHARED_BUDGET_COLLECTION,
  SHARED_BUDGET_DOC_ID,
} from './firebase';

export type SyncStatus = 'local' | 'connecting' | 'synced' | 'saving' | 'error';

export const CLIENT_SESSION_ID = `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

interface CloudBudgetDocument {
  appState: AppState;
  updatedAt: number;
  updatedBy: string;
}

/**
 * Strips undefined values cleanly and trims audit logs so the document stays well under Firestore's 1MB limit.
 */
function prepareStateForCloud(state: AppState): AppState {
  const safeLogs = Array.isArray(state.auditLogs) ? state.auditLogs.slice(0, 200) : [];
  // Keep uploaded logo only if reasonably sized (< 350 KB base64)
  const logoValue =
    state.logoType === 'image' && state.logoValue.length > 350_000
      ? '🏸'
      : state.logoValue;
  const logoType =
    state.logoType === 'image' && state.logoValue.length > 350_000
      ? 'emoji'
      : state.logoType;

  return JSON.parse(
    JSON.stringify({
      ...state,
      logoType,
      logoValue,
      auditLogs: safeLogs,
    })
  ) as AppState;
}

export function subscribeToCloudBudget(
  onRemoteState: (remote: AppState, isInitialEmpty: boolean) => void,
  onStatus: (status: SyncStatus, errorMessage?: string) => void
): Unsubscribe | null {
  const db = getFirebaseDb();
  if (!db) {
    onStatus('local');
    return null;
  }

  onStatus('connecting');
  const ref = doc(db, SHARED_BUDGET_COLLECTION, SHARED_BUDGET_DOC_ID);

  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        // First time ever connecting to this Firestore document — push current local state up.
        onStatus('synced');
        onRemoteState(null as unknown as AppState, true);
        return;
      }

      const data = snapshot.data() as Partial<CloudBudgetDocument>;
      if (!data?.appState) {
        onStatus('synced');
        return;
      }

      // Ignore snapshots echoed back from our own session write
      if (data.updatedBy === CLIENT_SESSION_ID) {
        onStatus('synced');
        return;
      }

      onStatus('synced');
      onRemoteState(data.appState, false);
    },
    (err) => {
      console.error('[Firebase Sync] Listen error:', err);
      onStatus('error', err.message || 'Unable to connect to Firestore');
    }
  );
}

export async function pushStateToCloud(state: AppState): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;

  const ref = doc(db, SHARED_BUDGET_COLLECTION, SHARED_BUDGET_DOC_ID);
  const payload: CloudBudgetDocument = {
    appState: prepareStateForCloud(state),
    updatedAt: Date.now(),
    updatedBy: CLIENT_SESSION_ID,
  };

  await setDoc(ref, payload);
}
