import { randomUUID } from 'node:crypto';
import mongoose, { Schema, type SchemaDefinition } from 'mongoose';
import type * as T from '../../src/lib/types';

export const id = { type: String, default: () => randomUUID() };
export const text = (def = '') => ({ type: String, default: def });
export const created = { type: Date, default: () => new Date() };
export type Doc<X> = Omit<X, 'id' | 'created_at'> & { _id: string; created_at: Date };
export function model<D = Record<string, unknown>>(name: string, collection: string, fields: SchemaDefinition, indexes: [Record<string, 1 | -1>, object?][] = []) {
  const schema = new Schema({ _id: id, ...fields }, { collection, versionKey: false });
  for (const [spec, options] of indexes) schema.index(spec, options);
  return mongoose.model<D>(name, schema as Schema<D>);
}
export type { T };
