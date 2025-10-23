import { glob } from "glob";
import path from "path";
import * as fs from "fs";
import * as types from "../types.js";

export const getConfigFromFile = (
  configPath?: string
): Record<string, unknown> => {
  // if no path provided, check root path for erdmaid.config.json file. If doesnt exist, return empty object.
  if (!configPath) {
    const defaultPath = path.join(process.cwd(), "erdmaid.config.json");
    if (glob.sync(defaultPath).length === 0) return {};

    configPath = defaultPath;
  }

  const { dir, base } = path.parse(configPath);

  if (!base) configPath = path.join(dir, "erdmaid.config.json");
  else if (base !== "erdmaid.config.json") {
    throw new Error(
      `${base} is not a valid config filename. Ensure to provide a path to a erdmaid.config.json file or its parent folder.`
    );
  }

  const rawConfig = fs.readFileSync(configPath, "utf8");
  return JSON.parse(rawConfig);
};

export const getModelsPaths = (
  ext: types.Ext = types.EXTENSIONS[0],
  basePath?: string
): string[] => {
  let modelsPaths: string[] = [];

  if (basePath && basePath.trim() !== "") {
    const parsed = path.parse(basePath);
    const hasGlob = basePath.includes("*");
    const hasExt = !!parsed.ext;

    // --- Case 1: Explicit glob pattern provided ---
    if (hasGlob) {
      modelsPaths = glob.sync(basePath, { ignore: "**/node_modules/**" });
    }
    // --- Case 2: File path (explicit file with extension) ---
    else if (hasExt) {
      modelsPaths = [basePath];
    }
    // --- Case 3: Directory path (no pattern or extension) ---
    else {
      const pattern = path.join(basePath, `**/*.model.${ext}`);
      modelsPaths = glob.sync(pattern, {
        ignore: "**/node_modules/**",
      });
    }

    if (modelsPaths.length === 0) {
      throw new Error(`No model files found at path or pattern "${basePath}".`);
    }

    // Sort so index files come last
    modelsPaths.sort((a, b) => (b.endsWith("index.ts") ? -1 : 0));
  } else {
    // --- Default behavior: recursive search for model files ---
    const defaultPattern = `**/models/**/*.model.${ext}`;
    modelsPaths = glob.sync(defaultPattern, {
      ignore: "**/node_modules/**",
    });

    if (modelsPaths.length === 0) {
      throw new Error(
        `No model files found with default pattern "${defaultPattern}". Please provide a path or pattern to your models.`
      );
    }
  }

  return modelsPaths.map((filename) => path.resolve(process.cwd(), filename));
};
