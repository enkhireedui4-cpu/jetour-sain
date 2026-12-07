import { describe, expect, it } from "vitest";
import { parseMnt } from "@/lib/schema";

describe("vehicle price parsing", () => {
  it.each([
    ["99,999,900 ₮", 99_999_900],
    ["209,999,900₮", 209_999_900],
    ["129,999,900 ₮-с", 129_999_900],
    ["129.9 сая ₮", 129_900_000],
    ["129,9 сая ₮-с", 129_900_000],
    ["Үнэ удахгүй", undefined],
    ["99,9999 ₮", undefined],
  ])("parses %s as %s", (price, expected) => {
    expect(parseMnt(price)).toBe(expected);
  });
});
