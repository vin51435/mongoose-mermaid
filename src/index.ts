import { Args, Command, Config, Interfaces, Flags, ux } from "@oclif/core";
import * as types from "./types.js";
import * as paths from "./helpers/paths.js";
import * as tsReader from "./helpers/tsReader.js";
import * as generator from "./helpers/generator.js";
import { loadModels, printModels } from "./parsers/utils.js";

type ResolvedConfig = {
  flags: Omit<
    MongooseMermaid.FlagConfig,
    "output" | "format" | "module" | "project" | "tsconfig-path"
  > & {
    output: string;
    project: string;
    "tsconfig-path": string;
    format: types.Ext;
    module: types.Module;
  };
  args: MongooseMermaid.Config["args"];
};

declare namespace MongooseMermaid {
  export type FlagConfig = types.Normalize<
    Omit<Interfaces.InferredFlags<(typeof MongooseMermaid)["flags"]>, "help">
  >;

  export type ArgConfig = types.Normalize<
    Interfaces.InferredArgs<(typeof MongooseMermaid)["args"]>
  >;

  export interface Config {
    flags: FlagConfig;
    args: ArgConfig;
  }
}

class MongooseMermaid extends Command {
  static override id = ".";

  static override description =
    "Generate a Mermaid ER diagram from your Mongoose schemas. Automatically detects models, relationships, and field types to build an ERD you can visualize using Mermaid.";

  static override flags = {
    config: Flags.string({
      char: "c",
      description: "Path to `mermaid.config.json` or its root folder.",
    }),
    format: Flags.string({
      options: types.EXTENSIONS,
      description: "Choose output language (js or ts).",
    }),
    module: Flags.string({
      options: types.MODULES,
      description: "Choose output module (esm or cjs).",
    }),
    output: Flags.string({
      char: "o",
      description:
        "[default: ./diagram.mmd] Path where the generated Mermaid file will be written.",
    }),
    project: Flags.string({
      char: "p",
      description: "[default: ./] Path of your root folder.",
    }),
    "dry-run": Flags.boolean({
      char: "d",
      description: "Print the Mermaid diagram instead of writing to file.",
    }),
    prettify: Flags.boolean({
      description: "Prettify Mermaid output (recommended for reading).",
      default: true,
    }),
    debug: Flags.boolean({
      description: "Enable verbose logging for debugging.",
    }),
    "tsconfig-path": Flags.string({
      description:
        "Path to your tsconfig.json file. If not provided, it will be detected automatically.",
    }),
    "no-experimental-resolver": Flags.boolean({
      description:
        "Turn off experimentalResolver of the ts-node. It would help to resolve conflicting issue with some external modules.",
    }),
    "dates-as-strings": Flags.boolean({
      description:
        "Dates will be typed as strings. Useful for types returned to a frontend by API requests.",
    }),
    help: Flags.help({ char: "h" }),
  };

  static override args = {
    model_path: Args.string({
      description:
        "Path or glob pattern to your Mongoose models. Supports folder paths, specific files, or patterns like './models/**/*.model.{ts,js}'.",
      required: false,
    }),
  };

  constructor(argv: string[] = [], config = new Config({ root: __dirname })) {
    super(argv, config);
  }

  private async getConfig(
    customConfig: MongooseMermaid.Config
  ): Promise<ResolvedConfig> {
    // get config from file
    const configFileFlags: Partial<MongooseMermaid.FlagConfig> =
      paths.getConfigFromFile(customConfig.flags.config);

    let format = configFileFlags?.format ?? customConfig.flags.format;
    let module = configFileFlags?.module ?? customConfig.flags.module;

    // Detect project language & module if not provided
    if (!format || !module) {
      const detectedFormat = paths.getProjectFormat();
      if (!format) format = detectedFormat.language;
      if (!module) module = detectedFormat.module;
    }

    return {
      flags: {
        ...configFileFlags,
        ...customConfig.flags,
        format: format as types.Ext,
        module: module as types.Module,
        "tsconfig-path":
          configFileFlags?.["tsconfig-path"] ??
          customConfig.flags["tsconfig-path"] ??
          configFileFlags?.project ??
          customConfig.flags.project ??
          "./",
        project: configFileFlags?.project ?? customConfig.flags.project ?? "./",
        output:
          configFileFlags?.output ??
          customConfig.flags.output ??
          "./diagram.mmd",
      },
      args: {
        ...configFileFlags,
        ...customConfig.args,
      },
    };
  }

  async run() {
    const customConfig = await this.parse(MongooseMermaid);
    try {
      console.log("run ran--->", JSON.stringify(customConfig));
      const config = await this.getConfig(customConfig);
      console.log("config--->", config);

      await this.generateMermaid(customConfig);
    } catch (error) {
      // console.error("error", error);
      this.error(error as Error, { exit: 1 });
    }
  }

  async generateMermaid(customConfig: MongooseMermaid.Config) {
    ux.action.start("Generating Mermaid ER diagram");

    // Merge user config with defaults
    const config = await this.getConfig(customConfig);
    console.log({ defaultConfig: config });

    const { flags, args } = config;

    // Resolve model paths
    const modelsPaths = paths.getModelsPaths(
      flags.format as types.Ext,
      args.model_path
    );

    console.log("modelsPaths out", modelsPaths);

    // Handle JS/TS workflow
    if (flags.format === "ts") {
      await this.handleTS(config, modelsPaths);
    } else if (flags.format === "js") {
      await this.handleJS(config, modelsPaths);
    }

    ux.action.stop();
    return;
  }

  async handleTS(config: ResolvedConfig, modelsPaths: string[]) {
    const { flags } = config;
    const cleanupTs = tsReader.registerUserTs(
      flags["tsconfig-path"],
      flags["no-experimental-resolver"]
    );

    const generatedFilePath = paths.cleanOutputPath(flags.output);

    console.log("generatedFilePath", generatedFilePath);
    let sourceFile = generator.createSourceFile(generatedFilePath);
    const datesAsStrings = flags["dates-as-strings"];

    const models = loadModels(modelsPaths, flags.module);
    console.log("models", models);
    printModels(models);
  }

  async handleJS(config: ResolvedConfig, modelsPaths: string[]) {}
}

export const COMMANDS = { MongooseMermaid };
