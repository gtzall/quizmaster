/** Where sealed records are kept. Nothing below this line ever sees what is inside them. */
export interface WriteOptions {
  /** Refuses to write over a record that is there. */
  createOnly?: boolean;
  /** Writes only on top of the version that was read. */
  ifMatch?: string;
  /** Days until the record goes away by itself. The local files ignore it. */
  ttlDays?: number;
}

export interface Backend {
  read(key: string): Promise<{ sealed: string; tag: string } | null>;
  /** False when `createOnly` found a record there, or `ifMatch` found another version. */
  write(key: string, sealed: string, opts?: WriteOptions): Promise<boolean>;
  /** Keys that begin with the prefix. */
  list(prefix: string): Promise<string[]>;
  /** A record that is not there is as good as deleted. */
  del(key: string): Promise<void>;
}
