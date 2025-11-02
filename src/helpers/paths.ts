import { glob } from "glob";
import path from "path";
import * as fs from "fs";
import * as types from "../types.js";
import * as process from "process";

export const getConfigFromFile = (
  configPath?: string
): Record<string, unknown> => {
  // if no path provided, check root path for erdmaid.config.json file. If doesnt exist, return empty object.
  if (!configPath) {
    const defaultPath = path.join(process.cwd(), "erdmaid.config.json");
    if (glob.sync(defaultPath).length === 0) return {};

    configPath = defaultPath;
  }

  let stat;
  try {
    stat = fs.statSync(configPath);
  } catch {
    throw new Error(`Config path "${configPath}" does not exist.`);
  }

  if (stat.isDirectory()) {
    configPath = path.join(configPath, "erdmaid.config.json");
  } else if (path.basename(configPath) !== "erdmaid.config.json") {
    throw new Error(
      `${path.basename(
        configPath
      )} is not a valid config filename. Ensure to provide a path to a erdmaid.config.json file or its parent folder.`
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
      const pattern = path.join(basePath, `**/*${ext}`).replace(/\\/g, "/");
      modelsPaths = glob.sync(pattern, { ignore: "**/node_modules/**" });
    }

    if (modelsPaths.length === 0) {
      throw new Error(`No model files found at path or pattern "${basePath}".`);
    }

    // Filter out directories
    modelsPaths = modelsPaths.filter((p) => {
      const fullPath = path.resolve(process.cwd(), p);
      return fs.statSync(fullPath).isFile();
    });

    // Sort so index files come last
    modelsPaths.sort((a, b) => (b.endsWith(`index.${ext}`) ? -1 : 0));
  } else {
    console.warn(
      "No model path provided. Defaulting to recursive search for model files inside current working directory."
    );

    // --- Default behavior: recursive search for model files ---
    const defaultPattern = `**/*${ext}`;
    modelsPaths = glob.sync(defaultPattern, { ignore: "**/node_modules/**" });

    if (modelsPaths.length === 0) {
      throw new Error(
        `No model files found with default pattern "${defaultPattern}". Please provide a path or pattern to your models.`
      );
    }

    // Filter out directories
    modelsPaths = modelsPaths.filter((p) => {
      const fullPath = path.resolve(process.cwd(), p);
      return fs.statSync(fullPath).isFile();
    });
  }

  return modelsPaths.map((filename) => path.resolve(process.cwd(), filename));
};

export const getProjectFormat = (baseDir = process.cwd()) => {
  const result: { language: types.Ext; module: types.Module } = {
    language: "js",
    module: "cjs",
  };

  const tsconfigPath = path.join(baseDir, "tsconfig.json");
  const pkgPath = path.join(baseDir, "package.json");

  // --- Detect language (TS or JS) ---
  if (fs.existsSync(tsconfigPath)) {
    result.language = "ts";
  } else {
    // Avoid scanning massive dirs unnecessarily
    const tsFiles = glob.sync("**/*.ts", {
      cwd: baseDir,
      ignore: ["**/node_modules/**", "**/*.d.ts"],
      nodir: true,
      absolute: false,
    });
    console.log("tsFiles", tsFiles);
    if (tsFiles.length > 0) result.language = "ts";
  }

  // --- Detect module system (ESM or CommonJS) ---
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      const type = pkg.type?.toLowerCase?.();
      if (type === "module") result.module = "esm";
      else result.module = "cjs";
    } catch {
      console.warn("⚠️ Could not parse package.json. Assuming CommonJS.");
    }
  } else {
    // Infer from extensions if no package.json
    const hasMjs =
      glob.sync("**/*.mjs", {
        cwd: baseDir,
        ignore: ["**/node_modules/**"],
        nodir: true,
      }).length > 0;
    const hasCjs =
      glob.sync("**/*.cjs", {
        cwd: baseDir,
        ignore: ["**/node_modules/**"],
        nodir: true,
      }).length > 0;

    if (hasMjs && hasCjs) {
      console.warn(
        "⚠️ Mixed .mjs and .cjs files detected. Treating as hybrid project."
      );
      result.module = "esm";
    } else if (hasMjs) {
      result.module = "esm";
    } else if (hasCjs) {
      result.module = "cjs";
    } else {
      // fallback: TypeScript projects often use ESM by default
      result.module = result.language === "ts" ? "esm" : "cjs";
    }
  }

  return result;
};

export const cleanOutputPath = (outputPath: string) => {
  const { dir, base, ext } = path.parse(outputPath);

  // if `ext` is not empty and not .mmd, throw
  if (ext !== "" && ext !== ".mmd") {
    throw new Error(
      "Invalid --ouput argument. Please provide a path to a .mmd file or a folder."
    );
  }

  // if extension is empty, means a folder path was provided. Join dir and base to create that path. If filepath was passed, sets to enclosing folder.
  const folderPath = ext === "" ? path.join(dir, base) : dir;
  const genFileName = ext === "" ? "diagram.mmd" : base;

  return path.join(folderPath, genFileName);
};
