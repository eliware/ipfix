import fs from "node:fs";

const files = ["ipfix.bash", "ipfix.fish", "ipfix.ps1", "_ipfix"];
const completions = Object.fromEntries(
  files.map((file) => [
    file,
    fs.readFileSync(new URL(`../../completions/${file}`, import.meta.url), "utf8"),
  ]),
);

export default completions;
