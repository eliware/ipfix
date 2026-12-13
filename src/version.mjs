import packageJson from "../package.json" with { type: "json" };

const VERSION = packageJson.version;
export default VERSION;
