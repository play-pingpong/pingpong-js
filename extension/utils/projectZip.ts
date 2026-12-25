import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

const isProjectFile = (path: string) => /\.(yml|suite\.yaml)$/.test(path) && !path.split('/').some((name) => name.startsWith('.') || name === '__MACOSX');

/** Reads the files of a project or a workspace in a zip. They can be inside a folder, which is how most tools zip one. */
export function unzipProject(data: Uint8Array): Record<string, string> {
  // shortcut: 5 MB per file keeps a harmful zip from filling the memory; raise it if a real project needs more
  const entries = unzipSync(data, { filter: ({ name, originalSize }) => isProjectFile(name) && originalSize < 5_000_000 });
  const roots = Object.keys(entries).filter((path) => /(^|\/)(opencollection|workspace)\.yml$/.test(path)).map((path) => path.slice(0, path.lastIndexOf('/') + 1));
  if (!roots.length) throw new Error('This zip has no PingPong or OpenCollection project (opencollection.yml is missing)');
  const root = roots.sort((a, b) => a.length - b.length)[0];
  return Object.fromEntries(
    Object.entries(entries).filter(([path]) => path.startsWith(root)).map(([path, content]) => [path.slice(root.length), strFromU8(content)])
  );
}

/** Puts the files in one folder, so unzipping gives a project folder */
export function zipProject(folder: string, files: Record<string, string>): Uint8Array<ArrayBuffer> {
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [`${folder}/${path}`, strToU8(text)]))) as Uint8Array<ArrayBuffer>;
}
