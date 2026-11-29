"use client";

import {
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ActionResult, TicketsState } from "@/lib/contracts";
import type { Ticket, TicketInput, TicketPatch } from "@/lib/domain/types";
import {
  LOCAL_STORAGE_KEY,
  createCloudStore,
  localStore,
  migrateLocalTickets,
  sortOldestFirst,
  toUserMessage,
  validateTicketInput,
  validateTicketPatch,
  type BulkStore,
  type TicketStore,
} from "@/lib/tickets";
import { recoverFromUnauthorized } from "@/lib/cloud/recovery";
import { AuthContext, SessionUserContext, TicketsContext } from "./contexts";

const DEVICE = "device";
const SESSION_ENDED = "Tu sesión ha terminado. Vuelve a iniciar sesión.";

interface Loaded {
  /** Scope (user id or "device") these tickets belong to. */
  scope: string | null;
  tickets: Ticket[];
  error: string | null;
}

function cloudStore(): BulkStore {
  return createCloudStore();
}

function storeFor(scope: string): TicketStore {
  return scope === DEVICE ? localStore : cloudStore();
}

export function TicketsProvider({ children }: { children: ReactNode }) {
  const auth = use(AuthContext);
  const { userId, dropSession, hasSession } = use(SessionUserContext);
  if (!auth) throw new Error("TicketsProvider must be rendered inside AuthProvider");

  // Null until we know whether there is a session: avoids flashing the device list.
  const scope = auth.status === "loading" ? null : (userId ?? DEVICE);

  const [loaded, setLoaded] = useState<Loaded>({ scope: null, tickets: [], error: null });
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const scopeRef = useRef<string | null>(null);

  useEffect(() => {
    if (scope === null) return;
    scopeRef.current = scope;
    // Compared against the ref, not a cancel flag: in strict mode the first run
    // may be the one that migrates, and its result must still be applied.
    const isCurrent = () => scopeRef.current === scope;

    const loadCloud = async () => {
      let notice: string | null = null;
      const migration = await migrateLocalTickets(localStore, cloudStore());
      if (migration.ok && migration.count > 0 && isCurrent()) setImportedCount(migration.count);
      if (!migration.ok) {
        notice = `${migration.message} Tus décimos siguen guardados en este dispositivo.`;
      }
      return { tickets: sortOldestFirst(await cloudStore().list()), notice };
    };

    const load = async () => {
      try {
        if (scope === DEVICE) {
          const tickets = sortOldestFirst(await localStore.list());
          if (isCurrent()) setLoaded({ scope, tickets, error: null });
          return;
        }
        // A 401 right after loading the page can be a transient session race: recheck once.
        const result = await recoverFromUnauthorized(loadCloud, hasSession);
        if (!isCurrent()) return;
        if (result.kind === "signedOut") {
          dropSession();
          return;
        }
        setLoaded({ scope, tickets: result.value.tickets, error: result.value.notice });
      } catch (error) {
        if (isCurrent()) setLoaded({ scope, tickets: [], error: toUserMessage(error) });
      }
    };
    void load();

    return () => {
      if (scopeRef.current === scope) scopeRef.current = null;
    };
  }, [scope, dropSession, hasSession]);

  // Two tabs in device mode: the `storage` event fires in the other tab.
  useEffect(() => {
    if (scope !== DEVICE) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== LOCAL_STORAGE_KEY) return;
      localStore
        .list()
        .then((tickets) => {
          if (scopeRef.current === DEVICE) {
            setLoaded({ scope: DEVICE, tickets: sortOldestFirst(tickets), error: null });
          }
        })
        .catch(() => {});
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [scope]);

  const mutate = useCallback(
    async (
      run: (store: TicketStore) => Promise<(tickets: Ticket[]) => Ticket[]>,
    ): Promise<ActionResult> => {
      const current = scopeRef.current;
      if (current === null) {
        return { ok: false, message: "Espera un momento e inténtalo de nuevo." };
      }
      try {
        const outcome = await recoverFromUnauthorized(() => run(storeFor(current)), hasSession);
        if (outcome.kind === "signedOut") {
          dropSession();
          return { ok: false, message: SESSION_ENDED };
        }
        const apply = outcome.value;
        // The user may have signed in or out while the request was running.
        if (scopeRef.current === current) {
          setLoaded((prev) =>
            prev.scope === current
              ? { scope: current, tickets: sortOldestFirst(apply(prev.tickets)), error: null }
              : prev,
          );
        }
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toUserMessage(error) };
      }
    },
    [dropSession, hasSession],
  );

  const add = useCallback(
    async (input: TicketInput): Promise<ActionResult> => {
      const valid = validateTicketInput(input);
      if (!valid.ok) return valid;
      return mutate(async (store) => {
        const created = await store.add(valid.value);
        return (tickets) => [...tickets, created];
      });
    },
    [mutate],
  );

  const update = useCallback(
    async (id: string, patch: TicketPatch): Promise<ActionResult> => {
      const valid = validateTicketPatch(patch);
      if (!valid.ok) return valid;
      return mutate(async (store) => {
        const updated = await store.update(id, valid.value);
        return (tickets) => tickets.map((t) => (t.id === id ? updated : t));
      });
    },
    [mutate],
  );

  const remove = useCallback(
    (id: string): Promise<ActionResult> =>
      mutate(async (store) => {
        await store.remove(id);
        return (tickets) => tickets.filter((t) => t.id !== id);
      }),
    [mutate],
  );

  const dismissImportNotice = useCallback(() => setImportedCount(null), []);

  const isLoaded = scope !== null && loaded.scope === scope;
  const value = useMemo<TicketsState>(
    () => ({
      tickets: isLoaded ? loaded.tickets : [],
      loading: !isLoaded,
      error: isLoaded ? loaded.error : null,
      storage: scope === null || scope === DEVICE ? "device" : "cloud",
      importedCount,
      dismissImportNotice,
      add,
      update,
      remove,
    }),
    [isLoaded, loaded, scope, importedCount, dismissImportNotice, add, update, remove],
  );

  return <TicketsContext value={value}>{children}</TicketsContext>;
}
