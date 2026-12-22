import { beforeEach, describe, expect, it } from "vitest";
import { currentToast, dismissToast, toast } from "@/components/ui/toaster";

beforeEach(dismissToast);

describe("toast", () => {
  it("shows only the latest message", () => {
    toast({ title: "first" });
    toast({ title: "second", variant: "destructive" });
    expect(currentToast()).toMatchObject({ title: "second", variant: "destructive" });
  });

  it("gives a repeated message a new id so its timer restarts", () => {
    toast({ title: "same" });
    const first = currentToast()?.id;
    toast({ title: "same" });
    expect(currentToast()?.id).not.toBe(first);
  });

  it("clears on dismiss", () => {
    toast({ title: "first" });
    dismissToast();
    expect(currentToast()).toBeNull();
  });
});
