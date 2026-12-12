import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MockBootClient } from "../api/mock/MockClients";
import { parseScenario } from "../api/scenario";
import { BootFlow } from "./BootFlow";

afterEach(cleanup);

// Each act() flushes one round of effects, so step the simulated boot in small ticks.
const tick = async (ms = 50) => {
  for (let t = 0; t < ms; t += 20) await act(() => new Promise((r) => setTimeout(r, 20)));
};
const client = (q = "") => new MockBootClient(parseScenario(new URLSearchParams(`speed=1000&${q}`)));

describe("boot flow", () => {
  it("lists the boot entries with image A selected", () => {
    render(<BootFlow client={client()} />);
    const opts = screen.getAllByRole("option");
    expect(opts.map((o) => o.textContent)).toEqual([
      "Trinity.OS 3.1.0 (image A, signed)",
      "Trinity.OS 3.0.4 (image B, rollback)",
      "Firmware setup",
    ]);
    expect(opts[0]!.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Booting in 3 s")).toBeTruthy();
  });

  it("stops the countdown on a key and boots on Enter", async () => {
    render(<BootFlow client={client()} />);
    const menu = screen.getByRole("listbox");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(screen.queryByText(/Booting in/)).toBeNull();
    fireEvent.keyDown(menu, { key: "Enter" });
    expect(screen.getByRole("progressbar", { name: "Boot progress" })).toBeTruthy();
    await tick(1200);
    expect(screen.getByRole("heading").textContent).toBe("Trinity.OS 3.0.4 (image B, rollback) is up");
  });

  it("asks for the passphrase and counts attempts", async () => {
    render(<BootFlow client={client("unlock=1")} />);
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Enter" });
    await tick(100);
    const input = screen.getByLabelText("Unlock sovereign-memory");
    fireEvent.change(input, { target: { value: "wrong" } });
    fireEvent.submit(input.closest("form")!);
    await tick();
    expect(screen.getByRole("alert").textContent).toBe("Passphrase rejected. 2 attempts left.");
    fireEvent.change(input, { target: { value: "trinity" } });
    fireEvent.submit(input.closest("form")!);
    await tick();
    expect(screen.queryByLabelText("Unlock sovereign-memory")).toBeNull();
  });

  it("switches to the verbose console on Esc", async () => {
    const { container } = render(<BootFlow client={client()} />);
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Enter" });
    await tick(5);
    fireEvent.keyDown(container.querySelector(".screen")!, { key: "Escape" });
    expect(screen.getByLabelText("Boot log").textContent).toMatch(/Trinity.OS 3.1.0/);
  });
});
