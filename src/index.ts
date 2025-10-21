import { Args, Command, Config, Interfaces, Flags } from "@oclif/core";
import * as types from "./types.js";
import * as cli from "./helpers/cli.js";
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
    jsFile: Flags.string({
      name: "js",
      description: "Configure Mongoose-mermaid using a JS file.",
    }),
    tsFile: Flags.string({
      name: "ts",
      description: "Configure Mongoose-mermaid using a TS file.",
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
    format: Flags.boolean({
      description: "Prettify Mermaid output (recommended for reading).",
      default: true,
    }),
    debug: Flags.boolean({
      description: "Enable verbose logging for debugging.",
    }),
    help: cli.helpFlag({ char: "h" }),
  };

  static override args = {
    model_path: Args.string({
      description: "Path to your Mongoose models folder",
      required: false,
    }),
  };

  constructor(argv: string[] = [], config = new Config({ root: __dirname })) {
    super(argv, config);
  }

  // @ts-expect-error: temporary unused function
  private async getConfig(customConfig: MongooseMermaid.Config) {
    const configFileFlags: Partial<MongooseMermaid.FlagConfig> =
      paths.getConfigFromFile(customConfig.flags.config);

    return {
      flags: {
        ...configFileFlags,
        ...customConfig.flags,
        config: undefined,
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
      console.log("run ran", customConfig);
      // await this.generateDiagram(customConfig);
    } catch (error) {
      this.error(error as Error, { exit: 1 });
    }
  }
}

export const COMMANDS = { MongooseMermaid };
