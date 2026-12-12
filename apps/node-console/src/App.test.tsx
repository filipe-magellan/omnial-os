import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";
import { MockNodeClient } from "./api/mock/MockNodeClient";

let client: MockNodeClient;
afterEach(() => {
  cleanup();
  client?.dispose();
  window.location.hash = "";
});

const mount = async (hash = "") => {
  window.location.hash = hash;
  client = new MockNodeClient({ live: false, fido2DelayMs: 0 });
  render(<App client={client} />);
  return screen.findByRole("heading", { level: 1 });
};

describe("node console", () => {
  it("renders the overview with pending Stamps", async () => {
    expect((await mount()).textContent).toBe("3 actions wait for your Stamp");
    expect(screen.getByText("Invariant health")).toBeTruthy();
    expect(screen.getByLabelText("3 pending")).toBeTruthy();
  });

  it("signs a Stamp with a PIN from the overview", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Sign Stamp" }));
    const dlg = screen.getByRole("dialog");
    fireEvent.change(within(dlg).getByLabelText("Node PIN"), { target: { value: "123456" } });
    await act(async () => fireEvent.click(within(dlg).getByRole("button", { name: "Sign with PIN" })));
    expect(await screen.findByText("2 actions wait for your Stamp")).toBeTruthy();
    expect(screen.getByText(/Stamp signed\. finance-reconciler may create a bank transfer/)).toBeTruthy();
  });

  it.each([
    ["#stamps", "Stamp requests"],
    ["#nhis", "NHIs and Passports"],
    ["#skills", "Skills and limits"],
    ["#invariants", "Invariants"],
    ["#audit", "Audit log"],
  ])("renders %s", async (hash, title) => {
    expect((await mount(hash)).textContent).toBe(title);
  });

  it("gates revoke on typing the NHI's name", async () => {
    await mount("#nhis");
    fireEvent.click(screen.getByRole("button", { name: "Revoke NHI" }));
    const dlg = screen.getByRole("dialog");
    const yes = within(dlg).getByRole("button", { name: "Revoke NHI" }) as HTMLButtonElement;
    expect(yes.disabled).toBe(true);
    fireEvent.change(within(dlg).getByLabelText(/to confirm/), { target: { value: "finance-reconciler" } });
    expect(yes.disabled).toBe(false);
    await act(async () => fireEvent.click(yes));
    expect(await screen.findByText(/finance-reconciler revoked/)).toBeTruthy();
  });

  it("filters the audit log", async () => {
    await mount("#audit");
    fireEvent.change(screen.getByLabelText("Filter entries"), { target: { value: "TRIPPED" } });
    expect(screen.getAllByRole("row")).toHaveLength(2);
  });
});
