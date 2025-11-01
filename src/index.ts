import { Args, Command, Config, Interfaces, Flags, ux } from "@oclif/core";
import * as types from "./types.js";
import * as paths from "./helpers/paths.js";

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

  private async getConfig(customConfig: MongooseMermaid.Config) {
    // get config from file
    const configFileFlags: Partial<MongooseMermaid.FlagConfig> =
      paths.getConfigFromFile(customConfig.flags.config);

    return {
      flags: {
        ...configFileFlags,
        ...customConfig.flags,
        output:
          configFileFlags?.output ??
          customConfig.flags.output ??
          "./diagram.mmd",
        format:
          configFileFlags?.format ??
          customConfig.flags.format ??
          types.EXTENSIONS[0],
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

    const { flags, args } = await this.getConfig(customConfig);
    console.log("inside generateMermaid", flags, args);

    // if file format not provided, default to js
    if (!flags.format || !flags.module) {
      const format = paths.getProjectFormat();
      console.log("format", format);
      flags.format = format.language;
      flags.module = format.module;
    }

    const modelsPaths = paths.getModelsPaths(
      flags.format as types.Ext,
      args.model_path
    );

    console.log("modelsPaths out", modelsPaths);

    if (flags.debug) {
      this.log("Debug mode enabled");
      process.env.DEBUG = "1";
    }

    ux.action.stop();
    return;
  }
}

export const COMMANDS = { MongooseMermaid };
