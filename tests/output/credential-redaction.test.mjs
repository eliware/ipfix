import { expect, test } from "@jest/globals";
import redactUrlCredentials from "../../src/output/credential-redaction.mjs";

test("formats config values without exposing URL credentials", () => {
  const displayed = redactUrlCredentials({
    url: "https://saved:secret@api.example",
    activeUrl: "https://user:sentinel@api.example",
    source: "environment",
  });
  expect(displayed.activeUrl).not.toContain("sentinel");
  expect(displayed.url).not.toContain("secret");
  expect(displayed.url).toContain("REDACTED");
  expect(redactUrlCredentials("https://api.example")).toBe("https://api.example");
  expect(redactUrlCredentials("https://user:secret@/invalid")).toBe("https://user:secret@/invalid");
  expect(redactUrlCredentials("url=https://user:secret@api.example/path?token=value; done")).toBe(
    "url=https://REDACTED:REDACTED@api.example/path?token=value; done",
  );
  expect(redactUrlCredentials(["plain", null, 3])).toEqual(["plain", null, 3]);
});
