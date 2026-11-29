import type { Ticket } from "@/lib/domain/types";
import { callApi, field } from "@/lib/cloud/api";
import { StoreError, type BulkStore } from "./store";
import { isTicket } from "./validation";

function asTickets(value: unknown): Ticket[] {
  if (!Array.isArray(value) || !value.every(isTicket)) {
    throw new StoreError("Hemos recibido datos que no entendemos. Inténtalo de nuevo.");
  }
  return value;
}

function asTicket(value: unknown): Ticket {
  return asTickets([value])[0];
}

/** Account store: thin wrapper over our /api/tickets routes (the user comes from the session cookie). */
export function createCloudStore(): BulkStore {
  return {
    async list() {
      const { body } = await callApi("/api/tickets");
      return asTickets(field(body, "tickets"));
    },
    async add(input) {
      const { body } = await callApi("/api/tickets", { method: "POST", json: input });
      return asTicket(field(body, "ticket"));
    },
    async addMany(inputs) {
      if (inputs.length === 0) return [];
      const { body } = await callApi("/api/tickets", { method: "POST", json: { tickets: inputs } });
      return asTickets(field(body, "tickets"));
    },
    async update(id, patch) {
      const { body } = await callApi(`/api/tickets/${encodeURIComponent(id)}`, {
        method: "PATCH",
        json: patch,
      });
      return asTicket(field(body, "ticket"));
    },
    async remove(id) {
      await callApi(`/api/tickets/${encodeURIComponent(id)}`, { method: "DELETE" });
    },
  };
}
