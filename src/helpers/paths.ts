import { glob } from "glob";
import path from "path";
import * as fs from "fs";

export const getConfigFromFile = (
  configPath?: string
): Record<string, unknown> => {
  // if no path provided, check root path for mtgen.config.json file. If doesnt exist, return empty object.
  if (!configPath) {
    const defaultPath = path.join(process.cwd(), "mtgen.config.json");
    if (glob.sync(defaultPath).length === 0) return {};

    configPath = defaultPath;
  }

  const { dir, base } = path.parse(configPath);

  if (!base) configPath = path.join(dir, "mtgen.config.json");
  else if (base !== "mtgen.config.json") {
    throw new Error(
      `${base} is not a valid config filename. Ensure to provide a path to a mtgen.config.json file or its parent folder.`
    );
  }

  const rawConfig = fs.readFileSync(configPath, "utf8");
  return JSON.parse(rawConfig);
};
