export default function redactUrlCredentials(value) {
  if (typeof value === "string") {
    try {
      const url = new URL(value);
      if (!url.username && !url.password) return value;
      url.username = "REDACTED";
      url.password = "REDACTED";
      return url.toString();
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) return value.map(redactUrlCredentials);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, redactUrlCredentials(item)]),
    );
  return value;
}
