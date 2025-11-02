import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import * as process from "process";
import {
  cleanOutputPath,
  getConfigFromFile,
  getModelsPaths,
  getProjectFormat,
} from "../../helpers/paths.js";

describe("getConfigFromFile integration tests", () => {
  const tempDir = path.join(os.tmpdir(), "erdmaid-test");
  const configFilePath = path.join(tempDir, "erdmaid.config.json");
  const originalCwd = process.cwd();

  beforeEach(() => {
    fs.mkdirSync(tempDir, { recursive: true });
  });

  afterEach(() => {
    process.chdir(originalCwd);
    if (fs.existsSync(configFilePath)) fs.unlinkSync(configFilePath);
    if (fs.existsSync(tempDir))
      fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("returns empty object when default config file does not exist", () => {
    process.chdir(tempDir);
    const result = getConfigFromFile();
    expect(result).toEqual({});
  });

  it("reads and parses config file from default path", () => {
    fs.writeFileSync(
      configFilePath,
      JSON.stringify({ testKey: "testValue" }),
      "utf8"
    );
    process.chdir(tempDir);
    const result = getConfigFromFile();
    expect(result).toEqual({ testKey: "testValue" });
  });

  it("uses provided configPath if it points to existing file", () => {
    const filePath = path.join(tempDir, "erdmaid.config.json");
    const configContent = { custom: true };
    fs.writeFileSync(filePath, JSON.stringify(configContent), "utf8");

    const result = getConfigFromFile(filePath);
    expect(result).toEqual(configContent);
  });

  it("throws error if provided filename is not erdmaid.config.json", () => {
    const wrongFile = path.join(tempDir, "config.json");
    fs.writeFileSync(wrongFile, '{"dummy":true}', "utf8");

    expect(() => getConfigFromFile(wrongFile)).toThrow(
      /config.json is not a valid config filename/
    );
  });

  it("constructs default path when base is empty", () => {
    // Provide directory path only
    const configFilePath = path.join(tempDir, "erdmaid.config.json");
    const configContent = { fromDir: true };
    fs.writeFileSync(configFilePath, JSON.stringify(configContent), "utf8");

    const result = getConfigFromFile(tempDir);
    expect(result).toEqual(configContent);
  });
});

describe("getModelsPaths integration tests", () => {
  const tempDir = path.join(os.tmpdir(), "models-test");
  const originalCwd = process.cwd();

  beforeEach(() => {
    fs.mkdirSync(tempDir, { recursive: true });
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    if (fs.existsSync(tempDir))
      fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("throws error when no basePath and no files found", () => {
    expect(() => getModelsPaths("ts")).toThrow(
      /No model files found with default pattern/
    );
  });

  it("finds all model files with default pattern when no basePath", () => {
    fs.mkdirSync("src", { recursive: true });
    fs.writeFileSync("src/user.model.ts", "");
    fs.writeFileSync("src/post.model.ts", "");

    const result = getModelsPaths("ts");
    expect(result).toEqual([
      path.resolve(process.cwd(), "src/user.model.ts"),
      path.resolve(process.cwd(), "src/post.model.ts"),
    ]);
  });

  it("uses explicit glob pattern from basePath", () => {
    fs.mkdirSync("src/models", { recursive: true });
    fs.writeFileSync("src/models/user.model.ts", "");

    const pattern = "src/models/*.model.ts";
    const result = getModelsPaths("ts", pattern);
    expect(result).toEqual([
      path.resolve(process.cwd(), "src/models/user.model.ts"),
    ]);
  });

  it("handles explicit file path with extension", () => {
    fs.mkdirSync("src/models", { recursive: true });
    const filepath = "src/models/user.model.ts";
    fs.writeFileSync(filepath, "");

    const result = getModelsPaths("ts", filepath);
    expect(result).toEqual([path.resolve(process.cwd(), filepath)]);
  });

  it("searches recursively in directory for model files", () => {
    fs.mkdirSync("models/nested", { recursive: true });
    fs.writeFileSync("models/user.model.ts", "");
    fs.writeFileSync("models/post.model.ts", "");
    fs.writeFileSync("models/nested/nested.model.ts", "");

    const result = getModelsPaths("ts", "models");
    expect(result).toEqual([
      path.resolve(process.cwd(), "models/user.model.ts"),
      path.resolve(process.cwd(), "models/post.model.ts"),
      path.resolve(process.cwd(), "models/nested/nested.model.ts"),
    ]);
  });

  it("searches recursively in directory for model files using pattern", () => {
    fs.mkdirSync("models/nested", { recursive: true });
    fs.writeFileSync("models/user.model.ts", "");
    fs.writeFileSync("models/post.model.ts", "");
    fs.writeFileSync("models/nested/nested.model.ts", "");

    const result = getModelsPaths("ts", "models/**");
    expect(result).toEqual([
      path.resolve(process.cwd(), "models/user.model.ts"),
      path.resolve(process.cwd(), "models/post.model.ts"),
      path.resolve(process.cwd(), "models/nested/nested.model.ts"),
    ]);
  });

  it("sorts paths so index files come last", () => {
    fs.mkdirSync("src/a", { recursive: true });
    fs.mkdirSync("src/b", { recursive: true });
    fs.writeFileSync("src/a/index.ts", "");
    fs.writeFileSync("src/b/user.model.ts", "");

    const result = getModelsPaths("ts", "src");
    expect(result[result.length - 1]).toContain("index.ts");
  });

  it("throws error when no files found with provided pattern", () => {
    expect(() => getModelsPaths("ts", "invalid/path/*.model.ts")).toThrow(
      /No model files found at path or pattern/
    );
  });
});

describe("getProjectFormat", () => {
  let tempDir: string;
  const make = (rel: string, content = "//noop") => {
    const abs = path.join(tempDir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, "utf8");
  };

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "projfmt-"));
  });

  afterEach(() => {
    // Recursively remove all created files/dirs
    fs.rmSync(tempDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("defaults to { js, cjs } if no indicators", () => {
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "cjs",
    });
  });

  it("detects TypeScript if tsconfig.json exists", () => {
    make("tsconfig.json", "{}");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "ts",
      module: "esm",
    });
  });

  it("detects TypeScript if any .ts file exists and no jsconfig/tsconfig", () => {
    make("lib/main.ts");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "ts",
      module: "esm",
    });
  });

  it("distinguishes language even with .d.ts present only", () => {
    make("types/global.d.ts");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "cjs",
    });
  });

  it("detects CJS from package.json without type", () => {
    make("package.json", `{}`);
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "cjs",
    });
  });

  it("detects ESM from package.json { type: 'module' }", () => {
    make("package.json", `{ "type": "module" }`);
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "esm",
    });
  });

  it("ignores case of type field in package.json", () => {
    make("package.json", `{ "type": "MODULE" }`);
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "esm",
    });
  });

  it("handles broken package.json gracefully", () => {
    make("package.json", `{"type": module,}`); // invalid JSON
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "cjs",
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("Could not parse package.json")
    );
  });

  it("infers module from lone .mjs file, no package.json", () => {
    make("file.mjs");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "esm",
    });
  });

  it("infers module from lone .cjs file, no package.json", () => {
    make("mod.cjs");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "cjs",
    });
  });

  it("prefers 'esm' and warns if .mjs and .cjs both present", () => {
    make("a.mjs");
    make("b.cjs");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "esm",
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("Mixed .mjs and .cjs files")
    );
  });

  it("TypeScript project with only .cjs files gets { ts, cjs }", () => {
    make("tsconfig.json", "{}");
    make("main.cjs");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "ts",
      module: "cjs",
    });
  });

  it("TypeScript project with only .mjs files gets { ts, esm }", () => {
    make("tsconfig.json", "{}");
    make("main.mjs");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "ts",
      module: "esm",
    });
  });

  it("TypeScript project with only source files (.ts) and no package.json defaults to esm", () => {
    make("index.ts");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "ts",
      module: "esm",
    });
  });

  it("ignores files in node_modules", () => {
    make("node_modules/dummy.ts");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "cjs",
    });
    make("node_modules/dummy.mjs");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "cjs",
    });
  });

  it("ignores .d.ts when scanning for .ts files for language", () => {
    make("types/global.d.ts");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "js",
      module: "cjs",
    });
    make("actual.ts");
    expect(getProjectFormat(tempDir)).toEqual({
      language: "ts",
      module: "esm",
    });
  });

  it("correct cwd fallback if no parameter is provided", () => {
    const orig = process.cwd();
    process.chdir(tempDir);
    try {
      make("tsconfig.json", "{}");
      expect(getProjectFormat()).toEqual({ language: "ts", module: "esm" });
    } finally {
      process.chdir(orig);
    }
  });
});

describe("cleanOutputPath", () => {
  it("returns path unchanged when .mmd file provided", () => {
    const inPath = path.join("output", "diagram.mmd");
    expect(cleanOutputPath(inPath)).toBe(inPath);
  });

  it("throws error for forbidden extension", () => {
    const inPath = path.join("output", "diagram.svg");
    expect(() => cleanOutputPath(inPath)).toThrow(
      "Invalid --ouput argument. Please provide a path to a .mmd file or a folder."
    );
  });

  it("throws error for .js extension", () => {
    const inPath = path.join("some", "file.js");
    expect(() => cleanOutputPath(inPath)).toThrow(
      "Invalid --ouput argument. Please provide a path to a .mmd file or a folder."
    );
  });

  it("generates diagram.mmd if folder path (no extension) provided", () => {
    const inPath = path.join("some", "folder");
    expect(cleanOutputPath(inPath)).toBe(
      path.join("some", "folder", "diagram.mmd")
    );
  });

  it("generates diagram.mmd for nested folders with base that is not a file", () => {
    const inPath = path.join("a", "b", "c");
    expect(cleanOutputPath(inPath)).toBe(
      path.join("a", "b", "c", "diagram.mmd")
    );
  });

  it("folder path that ends with slash still works", () => {
    const inPath = path.join("foo", "bar") + path.sep;
    // If path ends with separator, base is empty, so we get 'foo/bar/diagram.mmd'
    expect(cleanOutputPath(inPath)).toBe(
      path.join("foo", "bar", "diagram.mmd")
    );
  });

  it("single filename without extension results in folder+diagram.mmd", () => {
    expect(cleanOutputPath("output")).toBe(path.join("output", "diagram.mmd"));
  });

  it("single filename with .mmd returns same", () => {
    expect(cleanOutputPath("output.mmd")).toBe("output.mmd");
  });

  it("root path returns root/diagram.mmd", () => {
    expect(cleanOutputPath(path.sep)).toBe(path.join(path.sep, "diagram.mmd"));
  });

  it("deep path without extension returns correctly", () => {
    expect(cleanOutputPath(path.join("tmp", "x", "y"))).toBe(
      path.join("tmp", "x", "y", "diagram.mmd")
    );
  });

  it("handles empty string gracefully", () => {
    expect(cleanOutputPath("")).toBe(path.join("", "diagram.mmd"));
  });
});
