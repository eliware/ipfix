import path from "node:path";

const CONFIG_DIR = ".ipfix";
const CONFIG_FILE = "config.json";

function configPath(homeDir) {
  return path.join(homeDir, CONFIG_DIR, CONFIG_FILE);
}

function readConfig({ homeDir, fsImpl }) {
  const file = configPath(homeDir);
  try {
    return JSON.parse(fsImpl.readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

function activeUrl({ env, homeDir, fsImpl }) {
  return {
    url: env.IPFIX_URL || readConfig({ homeDir, fsImpl }).url || null,
    source: env.IPFIX_URL ? "environment" : "config",
  };
}

function normalizeUrl(value) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("URL must be an absolute http:// or https:// URL");
  }
  if (!["http:", "https:"].includes(parsed.protocol))
    throw new Error("URL must use http:// or https://");
  if (parsed.username || parsed.password) throw new Error("URL must not contain credentials");
  return parsed.toString().replace(/\/$/, "");
}

function writeConfig(url, { homeDir, fsImpl }) {
  const file = configPath(homeDir);
  fsImpl.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fsImpl.writeFileSync(file, `${JSON.stringify({ url }, null, 2)}\n`, { mode: 0o600 });
  return file;
}

function unsetConfig({ homeDir, fsImpl }) {
  try {
    fsImpl.unlinkSync(configPath(homeDir));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

export default { activeUrl, configPath, normalizeUrl, readConfig, unsetConfig, writeConfig };
