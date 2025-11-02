import type { MongooseModel } from "./types.js";
import * as types from "../types.js";
import { pathToFileURL } from "url";
import { createRequire } from "module";
const require = createRequire(import.meta.url);

export const loadModels = (
  modelsPaths: string[],
  moduleType: types.Module
): MongooseModel[] => {
  // We use a dict with model names as keys to ensure uniqueness. If the user exports the same model twice, we only want to register it once.
  const nameToModelMap: { [modelName: string]: MongooseModel } = {};

  // TODO: Type guard
  const checkAndRegisterModel = (obj: any): boolean => {
    if (!obj?.modelName || !obj?.schema) return false;
    nameToModelMap[obj.modelName] = obj;
    return true;
  };

  modelsPaths.forEach(async (singleModelPath: string) => {
    let exportedData;
    try {
      if (process.env.DEBUG) {
        console.log(
          "parser: Attempting to import model from path: " + singleModelPath
        );
      }

      exportedData = require(singleModelPath);

      console.log("exportedData", exportedData);
    } catch (err) {
      const error = (err as Error).message?.includes(
        `Cannot find module '${singleModelPath}'`
      )
        ? new Error(`Could not find a module at path ${singleModelPath}.`)
        : err;
      throw error;
    }

    const prevSchemaCount = Object.keys(nameToModelMap).length;

    // check if exported object is a model
    checkAndRegisterModel(exportedData);

    // iterate through each exported property, check if val is a schema and add to schemas if so
    for (const obj of Object.values(exportedData)) {
      checkAndRegisterModel(obj);
    }

    const schemaCount = Object.keys(nameToModelMap).length - prevSchemaCount;
    if (schemaCount === 0) {
      console.warn(
        `A module was found at ${singleModelPath}, but no new exported models were found. If this file contains a Mongoose schema, ensure it is exported and its name does not conflict with others.`
      );
    }
  });

  return Object.values(nameToModelMap);
};

export const printModels = (models: MongooseModel[]) => {
  for (const model of models) {
    console.log(`\nModel: ${model.modelName}`);
    const schema = model.schema;

    // Get all field definitions
    for (const [key, pathSchema] of Object.entries(schema.paths)) {
      console.log(`  ${key}: ${pathSchema.instance}`);
    }

    // Get schema options
    console.log("Options:", schema.options);

    // Get virtuals
    console.log("Virtuals:", Object.keys(schema.virtuals));

    // Get refs (relationships)
    const refs = Object.entries(schema.paths)
      .filter(([, p]: any) => p.options?.ref)
      .map(([key, p]: any) => ({ field: key, ref: p.options.ref }));
    console.log("Refs:", refs);

    // Get indexes
    console.log("Indexes:", schema.indexes());
  }
};
