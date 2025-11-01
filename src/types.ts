/**
 * Contains information parsed from ts-morph about various types for each model
 */
export type TsReaderModelTypes = {
  [modelName: string]: {
    /** mongoose method function types */
    methods: { [funcName: string]: string };
    /** mongoose static function types */
    statics: { [funcName: string]: string };
    /** mongoose query function types */
    query: { [funcName: string]: string };
    /** mongoose virtual types */
    virtuals: { [virtualName: string]: string };
    schemaVariableName?: string;
    modelVariableName?: string;
    filePath: string;
    /** comments found in the mongoose schema */
    comments: {
      path: string;
      comment: string;
    }[];
  };
};

/**
 * Helper type to find all undefined properties
 * @example
 * type Example = { a: string; b?: number; c: boolean | undefined };
 * type Result = UndefinedKeys<Example>; // "b" | "c"
 */
type UndefinedKeys<T> = {
  [K in keyof T]: undefined extends T[K] ? K : never;
}[keyof T];

/**
 * Helper type to make all undefined properties optional
 * @example
 * type Example = { a: string; b?: number; c: boolean | undefined };
 * type Result = MarkOptional<Example>; // { a: string; b?: number; c?: boolean }
 */
type MarkOptional<T, K extends keyof T = UndefinedKeys<T>> = Omit<T, K> &
  Partial<Pick<T, K>>;

/**
 * Helper type to normalize a type, removing all undefined properties
 * @example
 * type Example = { a: string; b?: number; c: boolean | undefined };
 * type Result = Normalize<Example>; // { a: string; b?: number; c?: boolean }
 */
type Resolve<T> = { [K in keyof T]: T[K] };
export type Normalize<T> = Resolve<MarkOptional<T>>;

export const EXTENSIONS = ["ts", "js"] as const;
export type Ext = (typeof EXTENSIONS)[number];

export const MODULES = ["cjs", "esm"] as const;
export type Module = (typeof MODULES)[number];
