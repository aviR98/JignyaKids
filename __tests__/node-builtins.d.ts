declare module 'node:fs' {
  export interface Dirent {
    name: string;
    isDirectory(): boolean;
  }
  const fs: {
    readFileSync(filePath: string, encoding: 'utf8'): string;
    readdirSync(dirPath: string, options: { withFileTypes: true }): Dirent[];
  };
  export default fs;
}

declare module 'node:path' {
  const path: {
    join(...segments: string[]): string;
    resolve(...segments: string[]): string;
    relative(from: string, to: string): string;
    sep: string;
  };
  export default path;
}

declare const process: {
  cwd(): string;
  env: Record<string, string | undefined>;
};
