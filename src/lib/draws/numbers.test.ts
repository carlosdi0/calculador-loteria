import { describe, expect, it } from "vitest";

import { normalizeTicketNumber } from "./numbers";

describe("normalizeTicketNumber", () => {
  it("pads to five digits", () => {
    expect(normalizeTicketNumber("48")).toBe("00048");
    expect(normalizeTicketNumber("5")).toBe("00005");
    expect(normalizeTicketNumber("79432")).toBe("79432");
  });

  it("strips spaces", () => {
    expect(normalizeTicketNumber(" 79 432 ")).toBe("79432");
  });

  it("rejects anything else", () => {
    for (const bad of ["", "   ", "123456", "12a45", "-1", "1.5", "٣٤"]) {
      expect(normalizeTicketNumber(bad)).toBeNull();
    }
  });
});
