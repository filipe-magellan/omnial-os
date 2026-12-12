import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MockInstallerClient } from "../api/mock/MockClients";
import { parseScenario } from "../api/scenario";
import { columnMajor, pickPositions, progressCount, size } from "../lib/format";
import { InstallerGui } from "./Gui";
import { InstallerTui } from "./Tui";
import { useInstaller } from "./useInstaller";

afterEach(cleanup);

const fast = (q = "") => new MockInstallerClient(parseScenario(new URLSearchParams(`speed=1000&${q}`)));
const tick = async (ms = 50) => {
  for (let t = 0; t < ms; t += 20) await act(() => new Promise((r) => setTimeout(r, 20)));
};

function Gui({ q }: { q?: string }) {
  return <InstallerGui inst={useInstaller(fast(q))} />;
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("format", () => {
  it("formats sizes and progress", () => {
    expect(size(1e12)).toBe("1.0 TB");
    expect(size(64e9)).toBe("64 GB");
    expect(progressCount(4.1e9, 12e9)).toBe("4.1 of 12.0 GB");
  });
  it("orders the word grid column-major", () => {
    const g = columnMajor(Array.from({ length: 24 }, (_, i) => i + 1), 6);
    expect(g.slice(0, 4).map((x) => x.n)).toEqual([1, 7, 13, 19]);
  });
  it("picks distinct sorted positions", () => {
    const p = pickPositions(24, 3);
    expect(new Set(p).size).toBe(3);
    expect([...p].sort((a, b) => a - b)).toEqual(p);
  });
});

describe("GUI installer", () => {
  it("runs all six steps on the sample machine", async () => {
    render(<Gui />);
    await tick();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Install Trinity.OS");
    click("Start installation");

    expect(screen.getByRole("button", { name: "Use this profile" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("radio", { name: /Workstation node/ }));
    click("Use this profile");

    // Disk: the danger action names the disk and needs the device name typed.
    fireEvent.click(screen.getByRole("radio", { name: /nvme0n1/ }));
    const erase = screen.getByRole("button", { name: "Erase nvme0n1 and install" });
    expect(erase).toHaveProperty("disabled", true);
    fireEvent.change(screen.getByLabelText("Type the device name to erase it"), { target: { value: "nvme0n1" } });
    expect(erase).toHaveProperty("disabled", false);
    expect(screen.getByRole("radio", { name: /sda/ })).toHaveProperty("disabled", true);
    fireEvent.click(erase);

    // Identity: generate, show the phrase, confirm three words.
    await tick();
    expect(screen.getByText(/public BIP39 test vector/)).toBeTruthy();
    click("I wrote them down");
    const inputs = screen.getAllByRole("textbox");
    expect(inputs).toHaveLength(3);
    for (const el of inputs) {
      const n = Number(el.closest("label")!.textContent!.replace(/\D/g, ""));
      fireEvent.change(el, { target: { value: n === 24 ? "art" : "abandon" } });
    }
    click("Confirm words");

    // Install runs to Done.
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/^Installing Trinity.OS/);
    await tick(400);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Trinity.OS 3.1.0 installed.");
    expect(screen.getByRole("button", { name: "Restart" })).toBeTruthy();
  });

  it("re-shows the phrase after a wrong word", async () => {
    render(<Gui />);
    await tick();
    click("Start installation");
    fireEvent.click(screen.getByRole("radio", { name: /Headless node/ }));
    click("Use this profile");
    fireEvent.click(screen.getByRole("radio", { name: /nvme1n1/ }));
    fireEvent.change(screen.getByLabelText("Type the device name to erase it"), { target: { value: "nvme1n1" } });
    click("Erase nvme1n1 and install");
    await tick();
    click("I wrote them down");
    for (const el of screen.getAllByRole("textbox")) fireEvent.change(el, { target: { value: "zoo" } });
    click("Confirm words");
    expect(screen.getByRole("alert").textContent).toMatch(/does not match/);
    expect(screen.getByLabelText("Recovery words")).toBeTruthy();
  });

  it("blocks the install without a TPM", async () => {
    render(<Gui q="tpm=0" />);
    await tick();
    expect(screen.getByRole("alert").textContent).toMatch(/TPM 2.0 not found/);
    expect(screen.getByRole("button", { name: "Start installation" })).toHaveProperty("disabled", true);
  });

  it("shows the Secure Boot caution badge", async () => {
    render(<Gui q="secureboot=0" />);
    await tick();
    expect(screen.getAllByText("Secure Boot off").length).toBeGreaterThan(0);
  });
});

describe("text-mode installer", () => {
  function Tui() {
    return <InstallerTui inst={useInstaller(fast())} />;
  }
  it("draws an 80 × 24 frame", async () => {
    const { container } = render(<Tui />);
    await tick();
    const lines = container.querySelector("pre")!.textContent!.replace(/\n$/, "").split("\n");
    expect(lines).toHaveLength(24);
    for (const l of lines) expect([...l]).toHaveLength(80);
    expect(lines[0]).toMatch(/^┌─ Trinity.OS installer ─+ 1 of 6  Welcome ─┐$/);
    expect(lines[22]).toMatch(/Enter start installation/);
  });
  it("moves through steps with the keyboard", async () => {
    const { container } = render(<Tui />);
    await tick();
    const pre = container.querySelector("pre")!;
    fireEvent.keyDown(pre, { key: "Enter" });
    expect(pre.textContent).toMatch(/2 of 6  Profile/);
    fireEvent.keyDown(pre, { key: "ArrowDown" });
    fireEvent.keyDown(pre, { key: "Enter" });
    expect(pre.textContent).toMatch(/3 of 6  Disk/);
    fireEvent.keyDown(pre, { key: "Tab" });
    for (const k of "nvme0n1") fireEvent.keyDown(pre, { key: k });
    expect(pre.textContent).toMatch(/Enter erase nvme0n1 and install/);
    fireEvent.keyDown(pre, { key: "Enter" });
    expect(pre.textContent).toMatch(/4 of 6  Identity/);
    for (const l of pre.textContent!.replace(/\n$/, "").split("\n")) expect([...l]).toHaveLength(80);
  });
});
