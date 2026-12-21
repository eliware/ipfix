import os from "node:os";
import fs from "node:fs";

export default { homeDir: () => os.homedir(), fsImpl: fs };
