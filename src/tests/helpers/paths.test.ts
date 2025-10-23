import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import * as process from "process";
import { getConfigFromFile, getModelsPaths } from "../../helpers/paths.js";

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
