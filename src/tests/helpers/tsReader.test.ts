import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

// Mock 'ts-node', 'tsconfig-paths', and 'resolve' before importing tested modules
vi.mock("ts-node", () => {
  return { register: vi.fn(() => undefined) };
});
vi.mock("tsconfig-paths", () => {
  return { register: vi.fn(() => () => {}) };
});
vi.mock("resolve", async (importOriginal) => {
  const actual = await importOriginal<typeof import("resolve")>();
  return {
    ...actual,
    sync: vi.fn(),
  };
});

// Import after mocks to ensure mocks take effect
import { parseTSConfig, registerUserTs } from "../../helpers/tsReader";
import { register as tsNodeRegister } from "ts-node";
import { register as tsconfigPathsRegister } from "tsconfig-paths";
import * as resolve from "resolve";

const writeJSON = (filePath: string, obj: any) =>
  fs.writeFileSync(filePath, JSON.stringify(obj, null, 2), "utf8");

describe("parseTSConfig", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tscfgtest-"));
    vi.resetAllMocks();
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("parses simple tsconfig.json correctly", () => {
    const cfg = {
      compilerOptions: { baseUrl: ".", paths: { "@/*": ["src/*"] } },
    };
    const tsconfigPath = path.join(tmpDir, "tsconfig.json");
    writeJSON(tsconfigPath, cfg);

    const parsed = parseTSConfig(tsconfigPath);

    expect(parsed).toMatchObject(cfg);
  });

  it("merges extended tsconfig.json recursively", () => {
    const baseCfg = {
      compilerOptions: {
        baseUrl: "baseUrlFromExtended",
        paths: { "@base/*": ["base/*"] },
      },
    };
    const childCfg = {
      extends: "./base.json",
      compilerOptions: { paths: { "@child/*": ["child/*"] } },
    };

    const basePath = path.join(tmpDir, "base.json");
    const childPath = path.join(tmpDir, "tsconfig.json");

    writeJSON(basePath, baseCfg);
    writeJSON(childPath, childCfg);

    vi.spyOn(resolve, "sync").mockReturnValue(basePath);

    const parsed = parseTSConfig(childPath);

    expect(parsed.compilerOptions.baseUrl).toBe("baseUrlFromExtended");
    expect(parsed.compilerOptions.paths).toMatchObject({
      "@base/*": ["base/*"],
      "@child/*": ["child/*"],
    });
  });

  it("child tsconfig baseUrl overrides extended baseUrl", () => {
    const baseCfg = {
      compilerOptions: {
        baseUrl: "baseFromExtended",
        paths: { "@base/*": ["base/*"] },
      },
    };
    const childCfg = {
      extends: "./base.json",
      compilerOptions: {
        baseUrl: "baseFromChild",
        paths: { "@child/*": ["child/*"] },
      },
    };

    const basePath = path.join(tmpDir, "base.json");
    const childPath = path.join(tmpDir, "tsconfig.json");

    writeJSON(basePath, baseCfg);
    writeJSON(childPath, childCfg);

    vi.spyOn(resolve, "sync").mockReturnValue(basePath);

    const parsed = parseTSConfig(childPath);

    expect(parsed.compilerOptions.baseUrl).toBe("baseFromChild");
  });

  it("throws on circular extends", () => {
    const circularCfgA = { extends: "./b.json", compilerOptions: {} };
    const circularCfgB = { extends: "./a.json", compilerOptions: {} };

    const aPath = path.join(tmpDir, "a.json");
    const bPath = path.join(tmpDir, "b.json");

    writeJSON(aPath, circularCfgA);
    writeJSON(bPath, circularCfgB);

    vi.spyOn(resolve, "sync").mockImplementation((p) =>
      p.endsWith("a.json") ? aPath : bPath
    );

    expect(() => parseTSConfig(aPath)).toThrow(); // avoid infinite recursion
  });
});

// describe("registerUserTs", () => {
//   let tmpDir: string;

//   beforeEach(() => {
//     tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "reguserts-"));
//     vi.resetAllMocks();
//     process.env.DEBUG = "";
//   });

//   afterEach(() => {
//     fs.rmSync(tmpDir, { recursive: true, force: true });
//     vi.restoreAllMocks();
//   });

//   it("throws if no tsconfig.json found", () => {
//     expect(() => registerUserTs(tmpDir, false)).toThrow(
//       /No tsconfig\.json file found/
//     );
//   });

//   it("throws if multiple tsconfig.json files found", () => {
//     const tsPath1 = path.join(tmpDir, "tsconfig.json");
//     const nestedDir = path.join(tmpDir, "nested");
//     fs.mkdirSync(nestedDir, { recursive: true });
//     const tsPath2 = path.join(nestedDir, "tsconfig.json");

//     fs.writeFileSync(tsPath1, "{}");
//     fs.writeFileSync(tsPath2, "{}");

//     expect(() => registerUserTs(tmpDir, false)).toThrow(
//       /Multiple tsconfig\.json files found/
//     );
//   });

//   it("registers ts-node and tsconfig-paths when paths are present", () => {
//     const tsconfigPath = path.join(tmpDir, "tsconfig.json");
//     const tsconfigWithPaths = {
//       compilerOptions: {
//         baseUrl: ".",
//         paths: { "@/*": ["src/*"] },
//       },
//     };
//     writeJSON(tsconfigPath, tsconfigWithPaths);

//     const cleanup = registerUserTs(tmpDir, false);

//     expect(tsNodeRegister).toHaveBeenCalledWith(
//       expect.objectContaining({
//         transpileOnly: true,
//         project: expect.stringContaining("tsconfig.json"),
//       })
//     );

//     expect(tsconfigPathsRegister).toHaveBeenCalledWith(
//       expect.objectContaining({
//         baseUrl: expect.any(String),
//         paths: tsconfigWithPaths.compilerOptions.paths,
//       })
//     );

//     expect(typeof cleanup).toBe("function");
//   });

//   it("registers ts-node but skips tsconfig-paths if no paths", () => {
//     const tsconfigPath = path.join(tmpDir, "tsconfig.json");
//     const noPathsConfig = {
//       compilerOptions: { baseUrl: "." },
//     };
//     writeJSON(tsconfigPath, noPathsConfig);

//     const cleanup = registerUserTs(tmpDir, true);

//     expect(tsNodeRegister).toHaveBeenCalled();
//     expect(tsconfigPathsRegister).not.toHaveBeenCalled();
//     expect(cleanup).toBeNull();
//   });

//   it("supports --noExperimentalResolver option", () => {
//     const tsconfigPath = path.join(tmpDir, "tsconfig.json");
//     writeJSON(tsconfigPath, {});

//     registerUserTs(tmpDir, true);

//     expect(tsNodeRegister).toHaveBeenCalledWith(
//       expect.objectContaining({ experimentalResolver: false })
//     );

//     registerUserTs(tmpDir, false);

//     expect(tsNodeRegister).toHaveBeenCalledWith(
//       expect.objectContaining({ experimentalResolver: true })
//     );
//   });

//   it("propagates JSON parse error with meaningful message", () => {
//     const badJsonPath = path.join(tmpDir, "tsconfig.json");
//     fs.writeFileSync(badJsonPath, "{badJson: }", "utf8");

//     expect(() => registerUserTs(tmpDir, false)).toThrow(
//       /Error parsing your tsconfig\.json file/
//     );
//   });

//   it("uses exact tsconfig.json file path when provided explicitly", () => {
//     const tsconfigCustom = path.join(tmpDir, "custom-tsconfig.json");
//     writeJSON(tsconfigCustom, {});

//     const cleanup = registerUserTs(tsconfigCustom, false);

//     expect(tsNodeRegister).toHaveBeenCalledWith(
//       expect.objectContaining({ project: tsconfigCustom })
//     );

//     expect(cleanup === null || typeof cleanup === "function").toBe(true);
//   });

//   it("supports DEBUG environment variable logging", () => {
//     process.env.DEBUG = "true";

//     const tsconfigPath = path.join(tmpDir, "tsconfig.json");
//     const cfg = {
//       compilerOptions: { baseUrl: ".", paths: { "@/*": ["src/*"] } },
//     };
//     writeJSON(tsconfigPath, cfg);

//     const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});

//     registerUserTs(tmpDir, false);

//     expect(consoleLogSpy).toHaveBeenCalled();

//     consoleLogSpy.mockRestore();
//   });
// });
