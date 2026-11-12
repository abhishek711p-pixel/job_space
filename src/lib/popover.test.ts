import { describe, expect, it } from "vitest";
import { menuHeight, placeMenu } from "@/lib/popover";

describe("placeMenu", () => {
  it("opens below when there's room", () => {
    expect(placeMenu({ top: 100, bottom: 140 }, 800, 288)).toEqual({
      side: "down",
      maxHeight: 288,
    });
  });

  it("opens above near the bottom of the screen", () => {
    const p = placeMenu({ top: 620, bottom: 660 }, 768, 226);
    expect(p.side).toBe("up");
    expect(p.maxHeight).toBe(226);
  });

  it("shrinks to the space it has", () => {
    expect(placeMenu({ top: 300, bottom: 340 }, 600, 288)).toEqual({
      side: "down",
      maxHeight: 244,
    });
  });

  it("stays below when below is still the bigger side", () => {
    expect(placeMenu({ top: 60, bottom: 100 }, 220, 288).side).toBe("down");
  });

  it("estimates menu height", () => {
    expect(menuHeight(3)).toBe(144);
    expect(menuHeight(40)).toBe(288);
  });
});
