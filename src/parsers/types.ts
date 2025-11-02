import mongoose from "mongoose";

export interface MongooseSchema extends mongoose.Schema {
  tree: { [key: string]: any };
  aliases: {
    [alias: string]: string;
  };
  childSchemas: { schema: MongooseSchema; model: any }[]; // TODO: mongoosemodel

  required: boolean;

  _isReplacedWithSchema?: boolean;
  _inferredInterfaceName?: string;
  _isSubdocArray?: boolean;
  _isSchemaMap?: boolean;
  _isDefaultSetToUndefined?: boolean;
}

export interface MongooseModel<
  T = any,
  TQueryHelpers = {},
  TMethods = {},
  TVirtuals = {}
> extends Omit<
    mongoose.Model<T, TQueryHelpers, TMethods, TVirtuals>,
    "schema"
  > {
  schema: MongooseSchema;
}
