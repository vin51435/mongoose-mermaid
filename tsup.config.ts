import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["cjs", "esm"],
  dts: true,
  outDir: "dist",
  target: "esnext",
  clean: true,
  sourcemap: true,
  splitting: false,
  external: ["mongoose"],
});
