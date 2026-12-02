import { describe, expect, it } from "bun:test";
import { parseLicenseExpression } from "./parse-license-expression";

describe("parseLicenseExpression", () => {
  it("should return unlicensed for UNLICENSED", () => {
    const licenseExpression = parseLicenseExpression("UNLICENSED");
    expect(licenseExpression).toEqual({ type: "unlicensed" });
  });

  it("should parse a single identifier", () => {
    const licenseExpression = parseLicenseExpression("MIT");
    expect(licenseExpression).toEqual({ type: "identifier", value: "MIT" });
  });

  it("should parse a compound expression", () => {
    const licenseExpression = parseLicenseExpression("(MIT OR ISC)");
    expect(licenseExpression).toEqual({
      type: "OR",
      expressions: [
        { type: "identifier", value: "MIT" },
        { type: "identifier", value: "ISC" }
      ]
    });
  });

  it("should parse a WITH expression", () => {
    const licenseExpression = parseLicenseExpression("GPL-2.0 WITH Classpath-exception-2.0");
    expect(licenseExpression).toEqual({
      type: "WITH",
      expressions: ["GPL-2.0", "Classpath-exception-2.0"]
    });
  });

  it("should throw for an invalid expression", () => {
    expect(() => parseLicenseExpression("(MIT")).toThrow();
  });
});
