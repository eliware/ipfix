export default function redactUrlCredentials(value) {
  if (typeof value === "string") {
    return value.replace(/https?:\/\/[^\s"'<>]+/giu, (candidate) => {
      try {
        const url = new URL(candidate);
        if (!url.username && !url.password) return candidate;
        url.username = "REDACTED";
        url.password = "REDACTED";
        return url.toString();
      } catch {
        return candidate;
      }
    });
  }
  if (Array.isArray(value)) return value.map(redactUrlCredentials);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, redactUrlCredentials(item)]),
    );
  return value;
}
