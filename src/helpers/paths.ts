import { glob } from "glob";
import path from "path";
import * as fs from "fs";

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

export const getModelsPaths = (basePath?: string): string[] => {
  let modelsPaths: string[];
  if (basePath && basePath !== "") {
    // base path, only check that path
    const { ext } = path.parse(basePath);

    // if path points to a folder, search for ts files in folder.
    const modelsFolderPath =
      ext === "" ? path.join(basePath, "*.ts") : basePath;

    console.log("modelsFolderPath", modelsFolderPath);

    modelsPaths = glob.sync(modelsFolderPath, {
      ignore: "**/node_modules/**",
    });

    if (modelsPaths.length === 0) {
      throw new Error(`No model files found found at path "${basePath}".`);
    }

    // Put any index files at the end of the array. This ensures that if an index.ts file re-exports models, the parser
    // picks up the models from the individual files and not the index.ts file so that the tsReader will also pick them up properly
    modelsPaths.sort((_a, b) => (b.endsWith("index.ts") ? -1 : 0));
  } else {
    // no base path, recursive search files in a `models/` folder
    const modelsFolderPath = `**/models/!(index).ts`;

    modelsPaths = glob.sync(modelsFolderPath, {
      ignore: "**/node_modules/**",
    });

    if (modelsPaths.length === 0) {
      throw new Error(
        `Recursive search could not find any model files at "**/models/!(index).ts". Please provide a path to your models folder.`
      );
    }
  }

  return modelsPaths.map((filename: string) =>
    path.join(process.cwd(), filename)
  );
};
