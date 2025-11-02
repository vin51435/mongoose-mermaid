import { glob } from "glob";
import path from "path";
import * as fs from "fs";
import resolve from "resolve";
import stripJsonComments from "strip-json-comments";
import { createRequire } from "module";
const require = createRequire(import.meta.url);

export function parseTSConfig(tsconfigFilePath: string) {
  const tsConfigString = fs.readFileSync(tsconfigFilePath, "utf8");

  const tsConfig = JSON.parse(stripJsonComments(tsConfigString));

  // Handle the case where the tsconfig.json file has a "extends" property
  if (tsConfig.extends) {
    // Resolve the path to the extended tsconfig.json file
    const extendedPath = resolve.sync(tsConfig.extends, {
      basedir: path.dirname(tsconfigFilePath),
    });

    // Read and merge paths from the extended tsconfig.json recursively
    const extendedConfig = parseTSConfig(extendedPath);
    // Merge paths from extendedConfig into tsConfig
    tsConfig.compilerOptions.paths = {
      ...extendedConfig.compilerOptions.paths,
      ...tsConfig.compilerOptions.paths,
    };

    // We only want to set the base URL if its not already set, since the child tsconfig should always overwrite extended tsconfigs.
    // So the first child we find with a base URL be the final base URL
    if (
      extendedConfig.compilerOptions.baseUrl &&
      !tsConfig.compilerOptions.baseUrl
    ) {
      tsConfig.compilerOptions.baseUrl = extendedConfig.compilerOptions.baseUrl;
    }
  }

  return tsConfig;
}

export const registerUserTs = (
  basePath: string,
  noExperimentalResolver: boolean
): (() => void) | null => {
  // Always normalize to POSIX slashes for glob
  const normalizedBase = basePath.replace(/\\/g, "/");

  const pathToSearch = normalizedBase.endsWith(".json")
    ? normalizedBase
    : `${normalizedBase.replace(/\/$/, "")}/**/tsconfig.json`;

  const files = glob.sync(pathToSearch, {
    ignore: ["**/node_modules/**"],
    nodir: true,
  });

  console.log({ pathToSearch, basePath, files });

  if (files.length === 0 || !files[0])
    throw new Error(`No tsconfig.json file found at path "${basePath}"`);
  else if (files.length > 1)
    throw new Error(
      `Multiple tsconfig.json files found. Please specify a more specific --project value.\nPaths found: ${files}`
    );

  const foundPath = path.isAbsolute(files[0])
    ? files[0]
    : path.join(process.cwd(), files[0]);

  if (process.env.DEBUG) {
    console.log(
      "tsreader: Registering tsconfig.json with ts-node at path: " + foundPath
    );
  }

  require("ts-node").register({
    transpileOnly: true,
    project: foundPath,
    experimentalResolver: !noExperimentalResolver,
    compilerOptions: {
      module: "commonjs",
      moduleResolution: "node",
    },
  });

  // handle path aliases
  try {
    if (process.env.DEBUG) {
      console.log(
        `tsreader: Parsing tsconfig.json at path '${foundPath}' to search for 'paths' field`
      );
    }
    const tsConfig = parseTSConfig(foundPath);
    console.log({ tsConfig });

    if (tsConfig?.compilerOptions?.paths) {
      const baseUrl = path.join(
        process.cwd(),
        tsConfig?.compilerOptions?.baseUrl ?? ""
      );
      if (process.env.DEBUG) {
        console.log(
          `tsreader: Found 'paths' field in tsconfig.json, registering project with tsconfig-paths using baseUrl '${baseUrl}'`
        );
      }

      const cleanup = require("tsconfig-paths").register({
        baseUrl,
        paths: tsConfig.compilerOptions.paths,
      });
      if (process.env.DEBUG) {
        console.log("tsreader: tsconfig-paths registered");
      }

      return cleanup;
    }

    return null;
  } catch (err) {
    throw new Error(
      `Error parsing your tsconfig.json file: ${(err as Error).message}`
    );
  }
};
