import { Command, Interfaces, Flags, Help } from "@oclif/core";

/**
 * A helper flag to show CLI help for the current command.
 * When invoked, it prints the command help and exits.
 *
 * @param opts - Optional overrides for the boolean flag configuration
 * @returns A boolean flag definition for oclif
 *
 * @example
 * static flags = {
 *   help: helpFlag(),
 * };
 */
export const helpFlag = (
  opts: Partial<Interfaces.BooleanFlag<boolean>> = {}
) => {
  return Flags.boolean({
    description: "Show CLI help.",
    ...opts,
    parse: async (_, cmd) => {
      // Show help for the current command class
      console.log("cmd", cmd);
      new Help(cmd.config).showCommandHelp(
        cmd.constructor as unknown as Command.Loadable
      );

      // Exit the process cleanly
      return cmd.exit(0) as never;
    },
  });
};
