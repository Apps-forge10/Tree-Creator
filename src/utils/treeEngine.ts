export type NodeType = 'file' | 'folder';

export interface TreeNode {
  id: string;
  type: NodeType;
  name: string;
  comment?: string;
  children?: TreeNode[];
  expanded?: boolean;
}

export type DropMode = 'before' | 'after' | 'inside';
export type ExportFormat = 'ascii' | 'svg' | 'html' | 'md' | 'json' | 'sh' | 'ps1';
export type ExportTheme = 'light' | 'dark' | 'minimal';

export type FileCategory =
  | 'react'
  | 'typescript'
  | 'javascript'
  | 'web'
  | 'style'
  | 'data'
  | 'config'
  | 'env'
  | 'markdown'
  | 'doc'
  | 'sheet'
  | 'image'
  | 'vector'
  | 'audio'
  | 'video'
  | 'archive'
  | 'font'
  | 'database'
  | 'shell'
  | 'test'
  | 'git'
  | 'docker'
  | 'lock'
  | 'security'
  | 'code'
  | 'binary'
  | 'text'
  | 'generic';

export interface FileVisual {
  ext: string;
  displayExt: string;
  shortLabel: string;
  category: FileCategory;
  categoryLabel: string;
  color: string;
  fg: '#1f2328' | '#ffffff';
  accentText: string;
  accentTextDark: string;
}

interface ExtSpec {
  color: string;
  category: FileCategory;
  label: string;
  short?: string;
}

const EXT_SPECS: Record<string, ExtSpec> = {
  // JavaScript & TypeScript
  js: { color: '#f1e05a', category: 'javascript', label: 'JavaScript', short: 'JS' },
  mjs: { color: '#f1e05a', category: 'javascript', label: 'ES Module JS', short: 'MJS' },
  cjs: { color: '#f1e05a', category: 'javascript', label: 'CommonJS', short: 'CJS' },
  jsx: { color: '#0ea5e9', category: 'react', label: 'React JSX', short: 'JSX' },
  ts: { color: '#3178c6', category: 'typescript', label: 'TypeScript', short: 'TS' },
  mts: { color: '#3178c6', category: 'typescript', label: 'TypeScript Module', short: 'MTS' },
  cts: { color: '#3178c6', category: 'typescript', label: 'TypeScript CommonJS', short: 'CTS' },
  tsx: { color: '#0284c7', category: 'react', label: 'React TSX', short: 'TSX' },

  // Web & Templates
  html: { color: '#e34c26', category: 'web', label: 'HTML', short: 'HTML' },
  htm: { color: '#e34c26', category: 'web', label: 'HTML', short: 'HTM' },
  xhtml: { color: '#e34c26', category: 'web', label: 'XHTML', short: 'XHT' },
  vue: { color: '#41b883', category: 'web', label: 'Vue Component', short: 'VUE' },
  svelte: { color: '#ff3e00', category: 'web', label: 'Svelte Component', short: 'SVL' },
  astro: { color: '#ff5d01', category: 'web', label: 'Astro Component', short: 'AST' },
  pug: { color: '#a86454', category: 'web', label: 'Pug Template', short: 'PUG' },
  ejs: { color: '#b4ca65', category: 'web', label: 'EJS Template', short: 'EJS' },
  hbs: { color: '#f0772b', category: 'web', label: 'Handlebars', short: 'HBS' },
  njk: { color: '#1c4913', category: 'web', label: 'Nunjucks', short: 'NJK' },
  liquid: { color: '#67b246', category: 'web', label: 'Liquid Template', short: 'LIQ' },
  razor: { color: '#512bd4', category: 'web', label: 'Razor View', short: 'RZR' },
  cshtml: { color: '#512bd4', category: 'web', label: 'Razor C#', short: 'CSH' },

  // Stylesheets
  css: { color: '#563d7c', category: 'style', label: 'CSS Stylesheet', short: 'CSS' },
  scss: { color: '#c6538c', category: 'style', label: 'SCSS Stylesheet', short: 'SCSS' },
  sass: { color: '#c6538c', category: 'style', label: 'Sass Stylesheet', short: 'SASS' },
  less: { color: '#1d365d', category: 'style', label: 'Less Stylesheet', short: 'LESS' },
  styl: { color: '#333333', category: 'style', label: 'Stylus Stylesheet', short: 'STYL' },
  pcss: { color: '#dd3a0a', category: 'style', label: 'PostCSS', short: 'PCSS' },

  // Data, Schema & Config
  json: { color: '#d4a017', category: 'data', label: 'JSON Data', short: 'JSON' },
  jsonc: { color: '#d4a017', category: 'data', label: 'JSON with Comments', short: 'JSNC' },
  json5: { color: '#d4a017', category: 'data', label: 'JSON5 Data', short: 'JSN5' },
  geojson: { color: '#2ea043', category: 'data', label: 'GeoJSON', short: 'GEO' },
  yml: { color: '#cb171e', category: 'config', label: 'YAML Config', short: 'YML' },
  yaml: { color: '#cb171e', category: 'config', label: 'YAML Config', short: 'YAML' },
  toml: { color: '#9c4221', category: 'config', label: 'TOML Config', short: 'TOML' },
  xml: { color: '#0060ac', category: 'data', label: 'XML Document', short: 'XML' },
  xsl: { color: '#0060ac', category: 'data', label: 'XSLT Stylesheet', short: 'XSL' },
  xsd: { color: '#0060ac', category: 'data', label: 'XML Schema', short: 'XSD' },
  plist: { color: '#555555', category: 'config', label: 'Property List', short: 'PLST' },
  ini: { color: '#6e7781', category: 'config', label: 'INI Config', short: 'INI' },
  cfg: { color: '#6e7781', category: 'config', label: 'Config File', short: 'CFG' },
  conf: { color: '#6e7781', category: 'config', label: 'Config File', short: 'CONF' },
  properties: { color: '#6e7781', category: 'config', label: 'Properties', short: 'PROP' },
  env: { color: '#eab308', category: 'env', label: 'Environment Vars', short: 'ENV' },
  graphql: { color: '#e10098', category: 'data', label: 'GraphQL Schema', short: 'GQL' },
  gql: { color: '#e10098', category: 'data', label: 'GraphQL Query', short: 'GQL' },
  proto: { color: '#2563eb', category: 'data', label: 'Protocol Buffers', short: 'PROT' },
  prisma: { color: '#2d3748', category: 'database', label: 'Prisma Schema', short: 'PRSM' },

  // Databases & Spreadsheets
  sql: { color: '#e38c00', category: 'database', label: 'SQL Query', short: 'SQL' },
  sqlite: { color: '#003b57', category: 'database', label: 'SQLite Database', short: 'SQLT' },
  sqlite3: { color: '#003b57', category: 'database', label: 'SQLite3 Database', short: 'SQLT' },
  db: { color: '#0f766e', category: 'database', label: 'Database File', short: 'DB' },
  mdb: { color: '#a4373a', category: 'database', label: 'Access Database', short: 'MDB' },
  parquet: { color: '#0ea5e9', category: 'database', label: 'Apache Parquet', short: 'PRQ' },
  avro: { color: '#1d4ed8', category: 'database', label: 'Apache Avro', short: 'AVRO' },
  csv: { color: '#1d6f42', category: 'sheet', label: 'CSV Spreadsheet', short: 'CSV' },
  tsv: { color: '#1d6f42', category: 'sheet', label: 'TSV Data', short: 'TSV' },
  xls: { color: '#1d6f42', category: 'sheet', label: 'Excel Workbook', short: 'XLS' },
  xlsx: { color: '#1d6f42', category: 'sheet', label: 'Excel Workbook', short: 'XLSX' },
  ods: { color: '#1d6f42', category: 'sheet', label: 'OpenDocument Sheet', short: 'ODS' },

  // Python & Data Science
  py: { color: '#3572a5', category: 'code', label: 'Python', short: 'PY' },
  pyi: { color: '#3572a5', category: 'code', label: 'Python Stub', short: 'PYI' },
  pyc: { color: '#6e7781', category: 'binary', label: 'Compiled Python', short: 'PYC' },
  pyd: { color: '#6e7781', category: 'binary', label: 'Python Extension', short: 'PYD' },
  ipynb: { color: '#f37626', category: 'data', label: 'Jupyter Notebook', short: 'IPY' },

  // Systems, JVM, Mobile & Backend Languages
  java: { color: '#b07219', category: 'code', label: 'Java', short: 'JAVA' },
  jar: { color: '#b07219', category: 'archive', label: 'Java Archive', short: 'JAR' },
  class: { color: '#b07219', category: 'binary', label: 'Java Bytecode', short: 'CLS' },
  kt: { color: '#a97bff', category: 'code', label: 'Kotlin', short: 'KT' },
  kts: { color: '#a97bff', category: 'code', label: 'Kotlin Script', short: 'KTS' },
  scala: { color: '#c22d40', category: 'code', label: 'Scala', short: 'SCLA' },
  sc: { color: '#c22d40', category: 'code', label: 'Scala Script', short: 'SC' },
  groovy: { color: '#4298b8', category: 'code', label: 'Groovy', short: 'GRVY' },
  gradle: { color: '#02303a', category: 'config', label: 'Gradle Build', short: 'GRDL' },
  go: { color: '#00add8', category: 'code', label: 'Go', short: 'GO' },
  mod: { color: '#00add8', category: 'config', label: 'Go Module', short: 'MOD' },
  sum: { color: '#6e7781', category: 'lock', label: 'Checksum File', short: 'SUM' },
  rs: { color: '#dea584', category: 'code', label: 'Rust', short: 'RS' },
  rlib: { color: '#dea584', category: 'binary', label: 'Rust Library', short: 'RLIB' },
  c: { color: '#555555', category: 'code', label: 'C Source', short: 'C' },
  h: { color: '#6b7280', category: 'code', label: 'C/C++ Header', short: 'H' },
  cpp: { color: '#f34b7d', category: 'code', label: 'C++ Source', short: 'CPP' },
  cc: { color: '#f34b7d', category: 'code', label: 'C++ Source', short: 'CC' },
  cxx: { color: '#f34b7d', category: 'code', label: 'C++ Source', short: 'CXX' },
  hpp: { color: '#f34b7d', category: 'code', label: 'C++ Header', short: 'HPP' },
  hh: { color: '#f34b7d', category: 'code', label: 'C++ Header', short: 'HH' },
  cs: { color: '#178600', category: 'code', label: 'C#', short: 'C#' },
  fs: { color: '#378bba', category: 'code', label: 'F#', short: 'F#' },
  fsx: { color: '#378bba', category: 'code', label: 'F# Script', short: 'FSX' },
  vb: { color: '#945db7', category: 'code', label: 'Visual Basic', short: 'VB' },
  php: { color: '#4f5d95', category: 'code', label: 'PHP', short: 'PHP' },
  phtml: { color: '#4f5d95', category: 'web', label: 'PHP Template', short: 'PHT' },
  rb: { color: '#701516', category: 'code', label: 'Ruby', short: 'RB' },
  erb: { color: '#701516', category: 'web', label: 'Ruby ERB', short: 'ERB' },
  gemspec: { color: '#701516', category: 'config', label: 'Ruby GemSpec', short: 'GEM' },
  swift: { color: '#f05138', category: 'code', label: 'Swift', short: 'SWFT' },
  m: { color: '#438eff', category: 'code', label: 'Objective-C', short: 'OBJC' },
  mm: { color: '#438eff', category: 'code', label: 'Objective-C++', short: 'MM' },
  dart: { color: '#00b4ab', category: 'code', label: 'Dart', short: 'DART' },
  zig: { color: '#ec915c', category: 'code', label: 'Zig', short: 'ZIG' },
  nim: { color: '#ffc200', category: 'code', label: 'Nim', short: 'NIM' },
  ex: { color: '#6e4a7e', category: 'code', label: 'Elixir', short: 'EX' },
  exs: { color: '#6e4a7e', category: 'code', label: 'Elixir Script', short: 'EXS' },
  erl: { color: '#b83998', category: 'code', label: 'Erlang', short: 'ERL' },
  hrl: { color: '#b83998', category: 'code', label: 'Erlang Header', short: 'HRL' },
  clj: { color: '#db5855', category: 'code', label: 'Clojure', short: 'CLJ' },
  cljs: { color: '#db5855', category: 'code', label: 'ClojureScript', short: 'CLJS' },
  hs: { color: '#5e5086', category: 'code', label: 'Haskell', short: 'HS' },
  lhs: { color: '#5e5086', category: 'code', label: 'Literate Haskell', short: 'LHS' },
  ml: { color: '#3be133', category: 'code', label: 'OCaml', short: 'ML' },
  mli: { color: '#3be133', category: 'code', label: 'OCaml Interface', short: 'MLI' },
  lua: { color: '#000080', category: 'code', label: 'Lua', short: 'LUA' },
  r: { color: '#198ce7', category: 'code', label: 'R Script', short: 'R' },
  rmd: { color: '#198ce7', category: 'markdown', label: 'R Markdown', short: 'RMD' },
  jl: { color: '#a270ba', category: 'code', label: 'Julia', short: 'JL' },
  pl: { color: '#0298c3', category: 'code', label: 'Perl', short: 'PL' },
  pm: { color: '#0298c3', category: 'code', label: 'Perl Module', short: 'PM' },
  cr: { color: '#000100', category: 'code', label: 'Crystal', short: 'CR' },
  v: { color: '#4f87c4', category: 'code', label: 'V / Verilog', short: 'V' },
  odin: { color: '#1d4ed8', category: 'code', label: 'Odin', short: 'ODIN' },
  sol: { color: '#aa6746', category: 'code', label: 'Solidity', short: 'SOL' },
  elm: { color: '#60b5cc', category: 'code', label: 'Elm', short: 'ELM' },
  coffee: { color: '#244776', category: 'code', label: 'CoffeeScript', short: 'COF' },

  // Shell, DevOps & Infra
  sh: { color: '#22863a', category: 'shell', label: 'Shell Script', short: 'SH' },
  bash: { color: '#22863a', category: 'shell', label: 'Bash Script', short: 'BASH' },
  zsh: { color: '#22863a', category: 'shell', label: 'Zsh Script', short: 'ZSH' },
  fish: { color: '#22863a', category: 'shell', label: 'Fish Script', short: 'FISH' },
  ksh: { color: '#22863a', category: 'shell', label: 'KornShell', short: 'KSH' },
  ps1: { color: '#012456', category: 'shell', label: 'PowerShell', short: 'PS1' },
  psm1: { color: '#012456', category: 'shell', label: 'PowerShell Module', short: 'PSM1' },
  bat: { color: '#4d5d53', category: 'shell', label: 'Batch Script', short: 'BAT' },
  cmd: { color: '#4d5d53', category: 'shell', label: 'Command Script', short: 'CMD' },
  tf: { color: '#7b42bc', category: 'config', label: 'Terraform', short: 'TF' },
  tfvars: { color: '#7b42bc', category: 'config', label: 'Terraform Vars', short: 'TFV' },
  hcl: { color: '#7b42bc', category: 'config', label: 'HCL Config', short: 'HCL' },
  nix: { color: '#5277c3', category: 'config', label: 'Nix Expression', short: 'NIX' },
  dockerfile: { color: '#2496ed', category: 'docker', label: 'Dockerfile', short: 'DKR' },
  dockerignore: { color: '#2496ed', category: 'docker', label: 'Docker Ignore', short: 'DKR' },
  gitignore: { color: '#f14e32', category: 'git', label: 'Git Ignore', short: 'GIT' },
  gitattributes: { color: '#f14e32', category: 'git', label: 'Git Attributes', short: 'GIT' },
  gitmodules: { color: '#f14e32', category: 'git', label: 'Git Submodules', short: 'GIT' },
  gitkeep: { color: '#f14e32', category: 'git', label: 'Git Keep', short: 'GIT' },

  // Docs & Text
  md: { color: '#083fa1', category: 'markdown', label: 'Markdown', short: 'MD' },
  mdx: { color: '#fcb32c', category: 'markdown', label: 'MDX Document', short: 'MDX' },
  markdown: { color: '#083fa1', category: 'markdown', label: 'Markdown', short: 'MD' },
  txt: { color: '#6e7781', category: 'text', label: 'Plain Text', short: 'TXT' },
  rtf: { color: '#475569', category: 'doc', label: 'Rich Text', short: 'RTF' },
  rst: { color: '#475569', category: 'doc', label: 'reStructuredText', short: 'RST' },
  adoc: { color: '#e40046', category: 'doc', label: 'AsciiDoc', short: 'ADOC' },
  org: { color: '#77aa99', category: 'doc', label: 'Org Mode', short: 'ORG' },
  tex: { color: '#3d6117', category: 'doc', label: 'LaTeX', short: 'TEX' },
  bib: { color: '#3d6117', category: 'doc', label: 'BibTeX', short: 'BIB' },
  pdf: { color: '#e34c26', category: 'doc', label: 'PDF Document', short: 'PDF' },
  doc: { color: '#2b579a', category: 'doc', label: 'Word Document', short: 'DOC' },
  docx: { color: '#2b579a', category: 'doc', label: 'Word Document', short: 'DOCX' },
  odt: { color: '#2b579a', category: 'doc', label: 'OpenDocument Text', short: 'ODT' },
  ppt: { color: '#d24726', category: 'doc', label: 'PowerPoint', short: 'PPT' },
  pptx: { color: '#d24726', category: 'doc', label: 'PowerPoint', short: 'PPTX' },
  odp: { color: '#d24726', category: 'doc', label: 'Presentation', short: 'ODP' },
  log: { color: '#64748b', category: 'text', label: 'Log File', short: 'LOG' },

  // Graphics & Media
  svg: { color: '#ff9900', category: 'vector', label: 'SVG Vector', short: 'SVG' },
  png: { color: '#8b5cf6', category: 'image', label: 'PNG Image', short: 'PNG' },
  jpg: { color: '#8b5cf6', category: 'image', label: 'JPEG Image', short: 'JPG' },
  jpeg: { color: '#8b5cf6', category: 'image', label: 'JPEG Image', short: 'JPG' },
  gif: { color: '#8b5cf6', category: 'image', label: 'GIF Image', short: 'GIF' },
  webp: { color: '#8b5cf6', category: 'image', label: 'WebP Image', short: 'WEBP' },
  avif: { color: '#8b5cf6', category: 'image', label: 'AVIF Image', short: 'AVIF' },
  heic: { color: '#8b5cf6', category: 'image', label: 'HEIC Image', short: 'HEIC' },
  ico: { color: '#8b5cf6', category: 'image', label: 'Icon File', short: 'ICO' },
  bmp: { color: '#8b5cf6', category: 'image', label: 'Bitmap Image', short: 'BMP' },
  tiff: { color: '#8b5cf6', category: 'image', label: 'TIFF Image', short: 'TIFF' },
  tif: { color: '#8b5cf6', category: 'image', label: 'TIFF Image', short: 'TIF' },
  psd: { color: '#31a8ff', category: 'vector', label: 'Photoshop', short: 'PSD' },
  ai: { color: '#ff9a00', category: 'vector', label: 'Illustrator', short: 'AI' },
  fig: { color: '#a259ff', category: 'vector', label: 'Figma Design', short: 'FIG' },
  sketch: { color: '#fdb300', category: 'vector', label: 'Sketch Design', short: 'SKT' },
  xd: { color: '#ff61f6', category: 'vector', label: 'Adobe XD', short: 'XD' },
  mp3: { color: '#ec4899', category: 'audio', label: 'MP3 Audio', short: 'MP3' },
  wav: { color: '#ec4899', category: 'audio', label: 'WAV Audio', short: 'WAV' },
  ogg: { color: '#ec4899', category: 'audio', label: 'OGG Audio', short: 'OGG' },
  flac: { color: '#ec4899', category: 'audio', label: 'FLAC Audio', short: 'FLAC' },
  aac: { color: '#ec4899', category: 'audio', label: 'AAC Audio', short: 'AAC' },
  m4a: { color: '#ec4899', category: 'audio', label: 'M4A Audio', short: 'M4A' },
  mp4: { color: '#ef4444', category: 'video', label: 'MP4 Video', short: 'MP4' },
  mov: { color: '#ef4444', category: 'video', label: 'QuickTime Video', short: 'MOV' },
  avi: { color: '#ef4444', category: 'video', label: 'AVI Video', short: 'AVI' },
  mkv: { color: '#ef4444', category: 'video', label: 'MKV Video', short: 'MKV' },
  webm: { color: '#ef4444', category: 'video', label: 'WebM Video', short: 'WEBM' },
  m4v: { color: '#ef4444', category: 'video', label: 'M4V Video', short: 'M4V' },

  // Fonts
  ttf: { color: '#dc2626', category: 'font', label: 'TrueType Font', short: 'TTF' },
  otf: { color: '#dc2626', category: 'font', label: 'OpenType Font', short: 'OTF' },
  woff: { color: '#dc2626', category: 'font', label: 'WOFF Font', short: 'WOFF' },
  woff2: { color: '#dc2626', category: 'font', label: 'WOFF2 Font', short: 'WOF2' },
  eot: { color: '#dc2626', category: 'font', label: 'EOT Font', short: 'EOT' },

  // Archives & Binaries
  zip: { color: '#78716c', category: 'archive', label: 'ZIP Archive', short: 'ZIP' },
  tar: { color: '#78716c', category: 'archive', label: 'TAR Archive', short: 'TAR' },
  gz: { color: '#78716c', category: 'archive', label: 'GZip Archive', short: 'GZ' },
  bz2: { color: '#78716c', category: 'archive', label: 'BZip2 Archive', short: 'BZ2' },
  xz: { color: '#78716c', category: 'archive', label: 'XZ Archive', short: 'XZ' },
  '7z': { color: '#78716c', category: 'archive', label: '7z Archive', short: '7Z' },
  rar: { color: '#78716c', category: 'archive', label: 'RAR Archive', short: 'RAR' },
  tgz: { color: '#78716c', category: 'archive', label: 'TGZ Archive', short: 'TGZ' },
  zst: { color: '#78716c', category: 'archive', label: 'Zstandard Archive', short: 'ZST' },
  wasm: { color: '#654ff0', category: 'binary', label: 'WebAssembly', short: 'WASM' },
  bin: { color: '#475569', category: 'binary', label: 'Binary File', short: 'BIN' },
  exe: { color: '#475569', category: 'binary', label: 'Executable', short: 'EXE' },
  dll: { color: '#475569', category: 'binary', label: 'Dynamic Library', short: 'DLL' },
  so: { color: '#475569', category: 'binary', label: 'Shared Object', short: 'SO' },
  dylib: { color: '#475569', category: 'binary', label: 'macOS Library', short: 'DYLB' },
  dmg: { color: '#475569', category: 'binary', label: 'Disk Image', short: 'DMG' },
  deb: { color: '#a81d33', category: 'archive', label: 'Debian Package', short: 'DEB' },
  rpm: { color: '#cc0000', category: 'archive', label: 'RPM Package', short: 'RPM' },
  apk: { color: '#3ddc84', category: 'archive', label: 'Android Package', short: 'APK' },
  aab: { color: '#3ddc84', category: 'archive', label: 'Android Bundle', short: 'AAB' },
  ipa: { color: '#0ea5e9', category: 'archive', label: 'iOS App Archive', short: 'IPA' },
  iso: { color: '#475569', category: 'archive', label: 'ISO Image', short: 'ISO' },

  // Lockfiles & Security
  lock: { color: '#6e7781', category: 'lock', label: 'Lockfile', short: 'LOCK' },
  pem: { color: '#059669', category: 'security', label: 'PEM Certificate', short: 'PEM' },
  crt: { color: '#059669', category: 'security', label: 'SSL Certificate', short: 'CRT' },
  cer: { color: '#059669', category: 'security', label: 'Certificate', short: 'CER' },
  key: { color: '#059669', category: 'security', label: 'Private Key', short: 'KEY' },
  pub: { color: '#059669', category: 'security', label: 'Public Key', short: 'PUB' },
  p12: { color: '#059669', category: 'security', label: 'PKCS#12 Cert', short: 'P12' },
  pfx: { color: '#059669', category: 'security', label: 'PFX Certificate', short: 'PFX' },
  gpg: { color: '#059669', category: 'security', label: 'GPG Key/Data', short: 'GPG' },
  asc: { color: '#059669', category: 'security', label: 'ASCII Armor', short: 'ASC' },
};

export const EXT_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(EXT_SPECS).map(([k, v]) => [k, v.color]),
);

const FALLBACK_PALETTE = [
  '#2563eb',
  '#0891b2',
  '#0d9488',
  '#16a34a',
  '#ca8a04',
  '#ea580c',
  '#dc2626',
  '#db2777',
  '#9333ea',
  '#6366f1',
  '#0284c7',
  '#4f46e5',
];

function hashExtensionColor(ext: string): string {
  let hash = 2166136261;
  for (let i = 0; i < ext.length; i++) {
    hash ^= ext.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return FALLBACK_PALETTE[(hash >>> 0) % FALLBACK_PALETTE.length];
}

function makeShortLabel(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9#+-]/g, '').toUpperCase();
  if (!clean) return 'FILE';
  if (clean.length <= 4) return clean;
  return clean.slice(0, 4);
}

export function darkenHexForLightBg(hex: string): string {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  if (h.length !== 6) return '#1f2328';
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#1f2328';
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum <= 0.56) return `#${h}`;
  // Darken bright yellows/cyans/light greens so icons & text stay high-contrast on white
  const factor = 0.56 / lum;
  const dr = Math.round(r * factor);
  const dg = Math.round(g * factor);
  const db = Math.round(b * factor);
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(dr)}${toHex(dg)}${toHex(db)}`;
}

export function lightenHexForDarkBg(hex: string): string {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  if (h.length !== 6) return '#e6edf3';
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#e6edf3';
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum >= 0.52) return `#${h}`;
  // Lift dark colors toward white so icons & shortLabels remain readable on #161b22
  const boost = Math.min(0.75, (0.56 - lum) / Math.max(0.25, 1 - lum));
  const lr = Math.round(r + (255 - r) * boost);
  const lg = Math.round(g + (255 - g) * boost);
  const lb = Math.round(b + (255 - b) * boost);
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(lr)}${toHex(lg)}${toHex(lb)}`;
}

export function createIdGenerator(start = 0): () => string {
  let uid = start;
  return () => `node-${++uid}`;
}

export function makeFile(name: string, nextId: () => string, comment?: string): TreeNode {
  const cleanComment = comment?.trim();
  return cleanComment
    ? { id: nextId(), type: 'file', name, comment: cleanComment }
    : { id: nextId(), type: 'file', name };
}

export function makeFolder(
  name: string,
  nextId: () => string,
  children: TreeNode[] = [],
  expanded = true,
  comment?: string,
): TreeNode {
  const cleanComment = comment?.trim();
  return cleanComment
    ? { id: nextId(), type: 'folder', name, children, expanded, comment: cleanComment }
    : { id: nextId(), type: 'folder', name, children, expanded };
}

export function createInitialTree(nextId: () => string): TreeNode {
  return makeFolder(
    'my-project',
    nextId,
    [
      makeFolder('src', nextId, [
        makeFile('index.js', nextId),
        makeFile('styles.css', nextId),
        makeFolder('components', nextId, [
          makeFile('Header.jsx', nextId),
          makeFile('Footer.jsx', nextId),
        ]),
      ]),
      makeFolder('public', nextId, [makeFile('favicon.ico', nextId)]),
      makeFile('package.json', nextId),
      makeFile('README.md', nextId),
    ],
    true,
  );
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  build: (nextId: () => string) => TreeNode;
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'react-vite',
    name: 'React + Vite',
    description: 'Standard React TypeScript SPA layout',
    build: (nextId) =>
      makeFolder('react-vite-app', nextId, [
        makeFolder('public', nextId, [makeFile('favicon.svg', nextId)]),
        makeFolder('src', nextId, [
          makeFolder('components', nextId, [
            makeFile('Navbar.tsx', nextId),
            makeFile('Button.tsx', nextId),
          ]),
          makeFolder('hooks', nextId, [makeFile('useDebounce.ts', nextId)]),
          makeFolder('utils', nextId, [makeFile('format.ts', nextId)]),
          makeFile('App.tsx', nextId),
          makeFile('main.tsx', nextId),
          makeFile('index.css', nextId),
        ]),
        makeFile('.gitignore', nextId),
        makeFile('index.html', nextId),
        makeFile('package.json', nextId),
        makeFile('tsconfig.json', nextId),
        makeFile('vite.config.ts', nextId),
      ]),
  },
  {
    id: 'nextjs-app',
    name: 'Next.js App Router',
    description: 'Full-stack Next.js src/app structure',
    build: (nextId) =>
      makeFolder('next-app', nextId, [
        makeFolder('src', nextId, [
          makeFolder('app', nextId, [
            makeFolder('api', nextId, [
              makeFolder('health', nextId, [makeFile('route.ts', nextId)]),
            ]),
            makeFolder('dashboard', nextId, [makeFile('page.tsx', nextId)]),
            makeFile('layout.tsx', nextId),
            makeFile('page.tsx', nextId),
            makeFile('globals.css', nextId),
          ]),
          makeFolder('components', nextId, [makeFile('Header.tsx', nextId)]),
          makeFolder('lib', nextId, [makeFile('db.ts', nextId)]),
        ]),
        makeFile('.env.example', nextId),
        makeFile('next.config.ts', nextId),
        makeFile('package.json', nextId),
      ]),
  },
  {
    id: 'express-api',
    name: 'Node + Express API',
    description: 'Layered REST API backend structure',
    build: (nextId) =>
      makeFolder('express-api', nextId, [
        makeFolder('src', nextId, [
          makeFolder('controllers', nextId, [makeFile('users.controller.ts', nextId)]),
          makeFolder('middleware', nextId, [makeFile('auth.ts', nextId)]),
          makeFolder('routes', nextId, [makeFile('index.ts', nextId)]),
          makeFolder('services', nextId, [makeFile('user.service.ts', nextId)]),
          makeFile('app.ts', nextId),
          makeFile('server.ts', nextId),
        ]),
        makeFolder('tests', nextId, [makeFile('users.test.ts', nextId)]),
        makeFile('Dockerfile', nextId),
        makeFile('package.json', nextId),
        makeFile('README.md', nextId),
      ]),
  },
  {
    id: 'python-fastapi',
    name: 'Python FastAPI',
    description: 'Modular Python backend with tests',
    build: (nextId) =>
      makeFolder('fastapi-service', nextId, [
        makeFolder('app', nextId, [
          makeFolder('api', nextId, [
            makeFile('__init__.py', nextId),
            makeFile('routes.py', nextId),
          ]),
          makeFolder('models', nextId, [makeFile('user.py', nextId)]),
          makeFile('__init__.py', nextId),
          makeFile('config.py', nextId),
          makeFile('main.py', nextId),
        ]),
        makeFolder('tests', nextId, [makeFile('test_routes.py', nextId)]),
        makeFile('.env.example', nextId),
        makeFile('pyproject.toml', nextId),
        makeFile('README.md', nextId),
      ]),
  },
  {
    id: 'empty',
    name: 'Empty Project',
    description: 'Start from a clean slate',
    build: (nextId) => makeFolder('my-project', nextId, [], true),
  },
];

export function getExt(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower === 'dockerfile' || lower.startsWith('dockerfile.')) return 'dockerfile';
  if (lower === '.env' || lower.startsWith('.env.')) return 'env';
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot < 0 || lastDot === trimmed.length - 1) return '';
  return trimmed.slice(lastDot + 1).toLowerCase();
}

export function getFileVisual(name: string): FileVisual {
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();

  const build = (
    ext: string,
    displayExt: string,
    shortLabel: string,
    category: FileCategory,
    categoryLabel: string,
    color: string,
  ): FileVisual => ({
    ext,
    displayExt,
    shortLabel,
    category,
    categoryLabel,
    color,
    fg: getContrastColor(color),
    accentText: darkenHexForLightBg(color),
    accentTextDark: lightenHexForDarkBg(color),
  });

  // 1. Special exact/prefix filenames
  if (
    lower === 'dockerfile' ||
    lower.startsWith('dockerfile.') ||
    lower.startsWith('docker-compose')
  ) {
    return build('dockerfile', 'Docker', 'DKR', 'docker', 'Docker', '#2496ed');
  }
  if (lower === '.env' || lower.startsWith('.env.')) {
    const suffix = lower === '.env' ? '.env' : `.env.${lower.slice(5)}`;
    return build('env', suffix, 'ENV', 'env', 'Environment Variables', '#eab308');
  }
  if (lower === 'makefile' || lower === 'gnumakefile' || lower === 'justfile') {
    return build('makefile', 'Make', 'MAKE', 'shell', 'Build Makefile', '#427819');
  }
  if (lower === 'cmakelists.txt') {
    return build('txt', '.txt', 'CMAK', 'config', 'CMake Config', '#064f8c');
  }
  if (lower === 'procfile' || lower === 'caddyfile' || lower === 'jenkinsfile' || lower === 'vagrantfile') {
    return build(lower, lower, makeShortLabel(lower), 'config', 'DevOps Config', '#2563eb');
  }
  if (lower === 'gemfile' || lower === 'rakefile' || lower === 'brewfile') {
    return build('rb', 'Ruby', 'RB', 'code', 'Ruby Manifest', '#701516');
  }
  if (lower === 'license' || lower === 'license.txt' || lower === 'license.md' || lower === 'copying') {
    const ext = getExt(trimmed) || 'license';
    return build(ext, ext === 'license' ? 'License' : `.${ext}`, 'LIC', 'doc', 'License', '#656d76');
  }
  if (lower === 'package-lock.json' || lower === 'yarn.lock' || lower === 'pnpm-lock.yaml' || lower === 'cargo.lock' || lower === 'poetry.lock') {
    const ext = getExt(trimmed) || 'lock';
    return build(ext, `.${ext}`, 'LOCK', 'lock', 'Dependency Lockfile', '#6e7781');
  }
  if (
    lower === '.editorconfig' ||
    lower === '.npmrc' ||
    lower === '.nvmrc' ||
    lower === '.browserslistrc' ||
    lower === '.htaccess' ||
    lower.startsWith('.eslintrc') ||
    lower.startsWith('.prettierrc') ||
    lower.startsWith('.babelrc') ||
    lower.startsWith('.stylelintrc') ||
    lower.startsWith('.yarnrc')
  ) {
    const ext = getExt(trimmed) || 'config';
    return build(ext, `.${ext}`, 'CFG', 'config', 'Tool Configuration', '#6e7781');
  }
  if (lower === '.eslintignore' || lower === '.prettierignore' || lower === '.npmignore') {
    const ext = getExt(trimmed);
    return build(ext, `.${ext}`, 'IGN', 'config', 'Ignore Rules', '#6e7781');
  }

  // 2. Compound suffixes (.d.ts, .test.ts, .spec.tsx, .stories.tsx, etc.)
  const ext = getExt(trimmed);
  if (/\.(d\.ts|d\.mts|d\.cts)$/i.test(lower)) {
    return build(ext, '.d.ts', 'DTS', 'typescript', 'TypeScript Declaration', '#2563eb');
  }
  if (/\.(test|spec|cy|e2e)\.[a-z0-9]+$/i.test(lower) || /^test_.*\.py$/i.test(lower)) {
    const badge = ext ? makeShortLabel(ext) : 'TST';
    return build(ext || 'test', ext ? `.${ext}` : 'Test', badge, 'test', `Test Suite (${ext ? `.${ext}` : 'test'})`, '#16a34a');
  }
  if (/\.stories\.[a-z0-9]+$/i.test(lower)) {
    return build(ext || 'stories', ext ? `.${ext}` : 'Story', 'STRY', 'react', 'Storybook Story', '#ff4785');
  }
  if (/\.config\.[a-z0-9]+$/i.test(lower) || /^tsconfig(\..+)?\.json$/i.test(lower)) {
    return build(ext || 'config', ext ? `.${ext}` : 'Config', makeShortLabel(ext || 'CFG'), 'config', `Configuration (.${ext})`, '#475569');
  }

  // 3. Standard registry lookup
  if (ext && EXT_SPECS[ext]) {
    const spec = EXT_SPECS[ext];
    return build(
      ext,
      `.${ext}`,
      spec.short ?? makeShortLabel(ext),
      spec.category,
      spec.label,
      spec.color,
    );
  }

  // 4. Universal deterministic fallback for ANY custom/unlisted extension
  if (ext) {
    const color = hashExtensionColor(ext);
    return build(
      ext,
      `.${ext}`,
      makeShortLabel(ext),
      'generic',
      `${ext.toUpperCase()} File (.${ext})`,
      color,
    );
  }

  // 5. Files without an extension
  return build('', 'no ext', 'FILE', 'text', 'File (no extension)', '#656d76');
}

export function getExtBadge(name: string): { label: string; bg: string; fg: string } {
  const visual = getFileVisual(name);
  return {
    label: visual.ext ? visual.shortLabel : 'FILE',
    bg: visual.color,
    fg: visual.fg,
  };
}

export function getContrastColor(hex: string): '#1f2328' | '#ffffff' {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  }
  if (h.length !== 6) return '#ffffff';
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#ffffff';
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#1f2328' : '#ffffff';
}

export function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[c] ?? c;
  });
}

export function findNode(
  node: TreeNode,
  id: string,
  parent: TreeNode | null = null,
): { node: TreeNode; parent: TreeNode | null } | null {
  if (node.id === id) return { node, parent };
  for (const c of node.children ?? []) {
    const res = findNode(c, id, node);
    if (res) return res;
  }
  return null;
}

export function isDescendant(ancestorNode: TreeNode, targetId: string): boolean {
  if (ancestorNode.id === targetId) return true;
  for (const c of ancestorNode.children ?? []) {
    if (isDescendant(c, targetId)) return true;
  }
  return false;
}

export function cloneTree(node: TreeNode): TreeNode {
  return {
    ...node,
    children: node.children ? node.children.map(cloneTree) : undefined,
  };
}

function reseedSubtree(node: TreeNode, nextId: () => string): TreeNode {
  return {
    ...node,
    id: nextId(),
    children: node.children ? node.children.map((c) => reseedSubtree(c, nextId)) : undefined,
  };
}

export function getVisibleNodeIds(root: TreeNode): string[] {
  const ids: string[] = [];
  const walk = (node: TreeNode) => {
    for (const c of node.children ?? []) {
      ids.push(c.id);
      if (c.type === 'folder' && c.expanded) {
        walk(c);
      }
    }
  };
  walk(root);
  return ids;
}

export function resolveAddTargetFolderId(root: TreeNode, selectedId: string | null): string {
  if (!selectedId) return root.id;
  const found = findNode(root, selectedId);
  if (!found) return root.id;
  if (found.node.type === 'folder') return found.node.id;
  if (found.parent) return found.parent.id;
  return root.id;
}

export function addChildNode(
  root: TreeNode,
  folderId: string,
  type: NodeType,
  nextId: () => string,
): { root: TreeNode; createdNode: TreeNode } {
  const next = cloneTree(root);
  const found = findNode(next, folderId);
  const target = found && found.node.type === 'folder' ? found.node : next;
  const name = type === 'folder' ? 'new-folder' : 'new-file.txt';
  const created = type === 'folder' ? makeFolder(name, nextId) : makeFile(name, nextId);
  target.children = target.children ?? [];
  target.children.push(created);
  target.expanded = true;
  return { root: next, createdNode: created };
}

export function addByPath(
  root: TreeNode,
  baseFolderId: string,
  rawInput: string,
  nextId: () => string,
): { root: TreeNode; lastCreatedId: string | null; createdCount: number } {
  const entries = rawInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (entries.length === 0) {
    return { root, lastCreatedId: null, createdCount: 0 };
  }

  const next = cloneTree(root);
  const foundBase = findNode(next, baseFolderId);
  const baseFolder =
    foundBase && foundBase.node.type === 'folder' ? foundBase.node : next;

  let lastCreatedId: string | null = null;
  let createdCount = 0;

  for (const entry of entries) {
    const endsWithSlash = entry.endsWith('/');
    const segments = entry
      .split('/')
      .map((seg) => seg.trim())
      .filter((seg) => seg.length > 0 && seg !== '.');
    if (segments.length === 0) continue;

    let current = baseFolder;
    current.expanded = true;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const isLast = i === segments.length - 1;
      const shouldBeFolder = !isLast || endsWithSlash;

      current.children = current.children ?? [];
      if (shouldBeFolder) {
        let existing = current.children.find(
          (c) => c.type === 'folder' && c.name === seg,
        );
        if (!existing) {
          existing = makeFolder(seg, nextId, [], true);
          current.children.push(existing);
          createdCount += 1;
        } else {
          existing.expanded = true;
        }
        lastCreatedId = existing.id;
        current = existing;
      } else {
        const created = makeFile(seg, nextId);
        current.children.push(created);
        lastCreatedId = created.id;
        createdCount += 1;
      }
    }
  }

  return { root: next, lastCreatedId, createdCount };
}

export function renameNode(root: TreeNode, id: string, newName: string): TreeNode {
  const trimmed = newName.trim();
  if (!trimmed) return root;
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found) return root;
  found.node.name = trimmed;
  return next;
}

export function setNodeComment(root: TreeNode, id: string, comment: string): TreeNode {
  const trimmed = comment.trim();
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found) return root;
  if (trimmed) {
    found.node.comment = trimmed;
  } else {
    delete found.node.comment;
  }
  return next;
}

export function duplicateNode(
  root: TreeNode,
  id: string,
  nextId: () => string,
): { root: TreeNode; duplicatedId: string | null } {
  if (id === root.id) return { root, duplicatedId: null };
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found || !found.parent?.children) return { root, duplicatedId: null };

  const copy = reseedSubtree(found.node, nextId);
  if (copy.type === 'file') {
    const dot = copy.name.lastIndexOf('.');
    copy.name =
      dot > 0
        ? `${copy.name.slice(0, dot)}-copy${copy.name.slice(dot)}`
        : `${copy.name}-copy`;
  } else {
    copy.name = `${copy.name}-copy`;
  }

  const idx = found.parent.children.indexOf(found.node);
  found.parent.children.splice(idx + 1, 0, copy);
  return { root: next, duplicatedId: copy.id };
}

export function toggleFolderExpanded(root: TreeNode, id: string): TreeNode {
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found || found.node.type !== 'folder') return root;
  found.node.expanded = !found.node.expanded;
  return next;
}

export function setFolderExpanded(
  root: TreeNode,
  id: string,
  expanded: boolean,
): TreeNode {
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found || found.node.type !== 'folder') return root;
  if (found.node.expanded === expanded) return root;
  found.node.expanded = expanded;
  return next;
}

export function expandAllNodes(root: TreeNode, expanded: boolean): TreeNode {
  const next = cloneTree(root);
  const walk = (n: TreeNode) => {
    if (n.type === 'folder') {
      n.expanded = expanded;
      (n.children ?? []).forEach(walk);
    }
  };
  walk(next);
  return next;
}

export function removeNode(root: TreeNode, id: string): TreeNode {
  if (root.id === id) return root;
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found || !found.parent?.children) return root;
  const idx = found.parent.children.indexOf(found.node);
  if (idx >= 0) {
    found.parent.children.splice(idx, 1);
  }
  return next;
}

export function filterTopLevelIds(root: TreeNode, ids: string[]): string[] {
  const wanted = new Set(ids.filter((id) => id && id !== root.id));
  if (wanted.size === 0) return [];
  const ordered: string[] = [];
  const walk = (node: TreeNode, ancestorSelected: boolean) => {
    for (const c of node.children ?? []) {
      const isSelected = wanted.has(c.id);
      if (isSelected && !ancestorSelected) {
        ordered.push(c.id);
      }
      if (c.type === 'folder' && c.children?.length) {
        walk(c, ancestorSelected || isSelected);
      }
    }
  };
  walk(root, false);
  return ordered;
}

export function removeNodes(root: TreeNode, ids: string[]): TreeNode {
  const topIds = filterTopLevelIds(root, ids);
  if (topIds.length === 0) return root;
  let next = root;
  for (const id of topIds) {
    next = removeNode(next, id);
  }
  return next;
}

export function duplicateNodes(
  root: TreeNode,
  ids: string[],
  nextId: () => string,
): { root: TreeNode; duplicatedIds: string[] } {
  const topIds = filterTopLevelIds(root, ids);
  if (topIds.length === 0) return { root, duplicatedIds: [] };
  let next = root;
  const duplicatedIds: string[] = [];
  for (const id of topIds) {
    const res = duplicateNode(next, id, nextId);
    next = res.root;
    if (res.duplicatedId) duplicatedIds.push(res.duplicatedId);
  }
  return { root: next, duplicatedIds };
}

export function moveNodesToFolder(
  root: TreeNode,
  ids: string[],
  targetFolderId: string,
): TreeNode {
  const topIds = filterTopLevelIds(root, ids);
  if (topIds.length === 0) return root;
  const next = cloneTree(root);
  const dstLookup = findNode(next, targetFolderId);
  if (!dstLookup || dstLookup.node.type !== 'folder') return root;
  const dstNode = dstLookup.node;

  const movingNodes: TreeNode[] = [];
  for (const id of topIds) {
    if (id === dstNode.id) continue;
    const found = findNode(next, id);
    if (!found || !found.parent?.children) continue;
    if (found.node.type === 'folder' && isDescendant(found.node, dstNode.id)) {
      continue;
    }
    const idx = found.parent.children.indexOf(found.node);
    if (idx >= 0) {
      found.parent.children.splice(idx, 1);
      movingNodes.push(found.node);
    }
  }

  if (movingNodes.length === 0) return root;
  dstNode.children = dstNode.children ?? [];
  dstNode.children.push(...movingNodes);
  dstNode.expanded = true;
  return next;
}

export function getAllFolders(
  root: TreeNode,
): Array<{ id: string; name: string; path: string; depth: number }> {
  const folders: Array<{ id: string; name: string; path: string; depth: number }> = [
    { id: root.id, name: root.name, path: `${root.name}/`, depth: 0 },
  ];
  const walk = (node: TreeNode, trail: string[], depth: number) => {
    for (const c of node.children ?? []) {
      if (c.type === 'folder') {
        const nextTrail = [...trail, c.name];
        folders.push({
          id: c.id,
          name: c.name,
          path: `${nextTrail.join('/')}/`,
          depth,
        });
        walk(c, nextTrail, depth + 1);
      }
    }
  };
  walk(root, [root.name], 1);
  return folders;
}

export function moveNode(
  root: TreeNode,
  movingId: string,
  targetId: string,
  mode: DropMode,
): TreeNode {
  if (movingId === targetId || movingId === root.id) return root;
  const next = cloneTree(root);
  const src = findNode(next, movingId);
  const dst = findNode(next, targetId);
  if (!src || !src.parent?.children || !dst) return root;
  if (src.node.type === 'folder' && isDescendant(src.node, dst.node.id)) {
    return root;
  }

  const oldIdx = src.parent.children.indexOf(src.node);
  if (oldIdx >= 0) {
    src.parent.children.splice(oldIdx, 1);
  }

  if (mode === 'inside') {
    if (dst.node.type !== 'folder') {
      return root;
    }
    dst.node.children = dst.node.children ?? [];
    dst.node.children.push(src.node);
    dst.node.expanded = true;
    return next;
  }

  const parent = dst.parent ?? next;
  parent.children = parent.children ?? [];
  const targetIdx = parent.children.indexOf(dst.node);
  const insertIdx = mode === 'before' ? targetIdx : targetIdx + 1;
  parent.children.splice(Math.max(0, insertIdx), 0, src.node);
  return next;
}

export function moveNodeToRootEnd(root: TreeNode, movingId: string): TreeNode {
  if (movingId === root.id) return root;
  const next = cloneTree(root);
  const src = findNode(next, movingId);
  if (!src || !src.parent?.children) return root;
  const oldIdx = src.parent.children.indexOf(src.node);
  if (oldIdx >= 0) {
    src.parent.children.splice(oldIdx, 1);
  }
  next.children = next.children ?? [];
  next.children.push(src.node);
  return next;
}

export function nudgeNodeVertical(
  root: TreeNode,
  id: string,
  direction: 'up' | 'down',
): TreeNode {
  if (id === root.id) return root;
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found || !found.parent?.children) return root;
  const siblings = found.parent.children;
  const idx = siblings.indexOf(found.node);
  if (idx < 0) return root;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= siblings.length) return root;
  siblings.splice(idx, 1);
  siblings.splice(targetIdx, 0, found.node);
  return next;
}

export function indentNode(root: TreeNode, id: string): TreeNode {
  if (id === root.id) return root;
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found || !found.parent?.children) return root;
  const siblings = found.parent.children;
  const idx = siblings.indexOf(found.node);
  if (idx <= 0) return root;
  const prevSibling = siblings[idx - 1];
  if (prevSibling.type !== 'folder') return root;
  siblings.splice(idx, 1);
  prevSibling.children = prevSibling.children ?? [];
  prevSibling.children.push(found.node);
  prevSibling.expanded = true;
  return next;
}

export function outdentNode(root: TreeNode, id: string): TreeNode {
  if (id === root.id) return root;
  const next = cloneTree(root);
  const found = findNode(next, id);
  if (!found || !found.parent || found.parent.id === next.id) return root;
  const grandLookup = findNode(next, found.parent.id);
  if (!grandLookup || !grandLookup.parent?.children || !found.parent.children) {
    return root;
  }
  const idx = found.parent.children.indexOf(found.node);
  if (idx < 0) return root;
  found.parent.children.splice(idx, 1);
  const parentIdx = grandLookup.parent.children.indexOf(found.parent);
  grandLookup.parent.children.splice(parentIdx + 1, 0, found.node);
  return next;
}

export function sortTreeAlphabetically(root: TreeNode): TreeNode {
  const next = cloneTree(root);
  const walk = (node: TreeNode) => {
    if (node.type !== 'folder' || !node.children) return;
    node.children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
    node.children.forEach(walk);
  };
  walk(next);
  return next;
}

export function sortFolderChildren(root: TreeNode, folderId: string): TreeNode {
  const next = cloneTree(root);
  const found = findNode(next, folderId);
  if (!found || found.node.type !== 'folder' || !found.node.children) return root;
  found.node.children.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
  return next;
}

export function getNodePath(root: TreeNode, id: string): string | null {
  if (id === root.id) return root.name;
  const walk = (node: TreeNode, trail: string[]): string | null => {
    for (const c of node.children ?? []) {
      const nextTrail = [...trail, c.name];
      if (c.id === id) return nextTrail.join('/');
      if (c.type === 'folder') {
        const res = walk(c, nextTrail);
        if (res) return res;
      }
    }
    return null;
  };
  return walk(root, []);
}

export function parseTextToNodes(
  rawText: string,
  nextId: () => string,
): { rootName?: string; nodes: TreeNode[] } {
  const trimmed = rawText.trim();
  if (!trimmed) return { nodes: [] };

  // 1. Try JSON first
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const toNode = (obj: unknown): TreeNode | null => {
        if (!obj || typeof obj !== 'object') return null;
        const rec = obj as Record<string, unknown>;
        const name = typeof rec.name === 'string' ? rec.name.trim() : '';
        if (!name) return null;
        const comment = typeof rec.comment === 'string' ? rec.comment.trim() : undefined;
        if (rec.type === 'folder' || Array.isArray(rec.children)) {
          const kids = Array.isArray(rec.children)
            ? rec.children.map(toNode).filter((x): x is TreeNode => x !== null)
            : [];
          return makeFolder(name, nextId, kids, Boolean(rec.expanded ?? true), comment);
        }
        return makeFile(name, nextId, comment);
      };

      if (Array.isArray(parsed)) {
        return {
          nodes: parsed.map(toNode).filter((x): x is TreeNode => x !== null),
        };
      }
      const single = toNode(parsed);
      if (single) {
        if (single.type === 'folder' && single.children) {
          return { rootName: single.name, nodes: single.children };
        }
        return { nodes: [single] };
      }
    } catch {
      // Fall through to text parsers
    }
  }

  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0 && !l.trim().startsWith('#'));

  if (lines.length === 0) return { nodes: [] };

  // 2. Check if lines look like flat slash-paths (no box drawing & no leading indent)
  const hasBoxChars = lines.some((l) => /[├└│┌─]/.test(l));
  const hasIndentation = lines.some((l) => /^(\s{2,}|\t)/.test(l));
  const hasSlashPaths = lines.some((l) => l.includes('/'));

  if (!hasBoxChars && !hasIndentation && hasSlashPaths) {
    let tempRoot = makeFolder('__temp__', nextId, [], true);
    for (const line of lines) {
      const clean = line.replace(/^[-*•]\s+/, '').trim();
      if (!clean) continue;
      const res = addByPath(tempRoot, tempRoot.id, clean, nextId);
      tempRoot = res.root;
    }
    return { nodes: tempRoot.children ?? [] };
  }

  // 3. Parse ASCII tree or indented / Markdown tree
  const parsedItems: Array<{ depth: number; name: string; explicitFolder: boolean; comment?: string }> = [];

  for (const rawLine of lines) {
    // Strip ASCII tree prefixes while counting visual depth
    let depth = 0;
    let rest = rawLine;

    if (hasBoxChars || /^[│├└\s]+/.test(rawLine)) {
      const match = rawLine.match(/^([│|\s]*)(?:[├└]──\s*|[├└]─\s*)?(.*)$/);
      if (match) {
        const prefix = match[1] ?? '';
        // Each tree level is typically 4 chars ("│   " or "    ") or 2 chars
        const step = prefix.includes('│') || prefix.length >= 4 ? 4 : 2;
        depth = Math.floor(prefix.replace(/\t/g, '    ').length / step);
        if (/[├└]/.test(rawLine)) depth += 1;
        rest = match[2] ?? '';
      }
    }

    // Extract optional inline comment (`  # comment` or ` # comment`)
    let comment: string | undefined;
    const commentMatch = rest.match(/^(.*?)\s+#\s+(.+)$/);
    if (commentMatch && commentMatch[1].trim().length > 0) {
      rest = commentMatch[1];
      comment = commentMatch[2].trim();
    }

    // Strip markdown bullets / emojis / bold markers
    rest = rest
      .replace(/^[-*•]\s+/, '')
      .replace(/^[📁📂📄]\s*/, '')
      .replace(/\*\*/g, '')
      .trim();

    if (!rest) continue;
    const explicitFolder = rest.endsWith('/');
    const cleanName = explicitFolder ? rest.slice(0, -1).trim() : rest;
    if (!cleanName) continue;

    parsedItems.push({ depth, name: cleanName, explicitFolder, comment });
  }

  if (parsedItems.length === 0) return { nodes: [] };

  // If first item is depth 0 and all subsequent items have depth >= 1, treat first item as rootName
  let rootName: string | undefined;
  let startIdx = 0;
  if (
    parsedItems.length > 1 &&
    parsedItems[0].depth === 0 &&
    parsedItems.slice(1).every((it) => it.depth >= 1)
  ) {
    rootName = parsedItems[0].name;
    startIdx = 1;
  }

  const rootNodes: TreeNode[] = [];
  const stack: Array<{ depth: number; node: TreeNode }> = [];

  for (let i = startIdx; i < parsedItems.length; i++) {
    const item = parsedItems[i];
    const nextItem = parsedItems[i + 1];
    const hasChildren = Boolean(nextItem && nextItem.depth > item.depth);
    const isFolder = item.explicitFolder || hasChildren;
    const node = isFolder
      ? makeFolder(item.name, nextId, [], true, item.comment)
      : makeFile(item.name, nextId, item.comment);

    while (stack.length > 0 && stack[stack.length - 1].depth >= item.depth) {
      stack.pop();
    }

    if (stack.length === 0) {
      rootNodes.push(node);
    } else {
      const parent = stack[stack.length - 1].node;
      if (parent.type === 'file') {
        parent.type = 'folder';
        parent.expanded = true;
        parent.children = parent.children ?? [];
      }
      parent.children = parent.children ?? [];
      parent.children.push(node);
    }

    if (node.type === 'folder') {
      stack.push({ depth: item.depth, node });
    }
  }

  return { rootName, nodes: rootNodes };
}

export function countTreeStats(root: TreeNode): { files: number; folders: number } {
  let files = 0;
  let folders = 0;
  const walk = (n: TreeNode, isRoot: boolean) => {
    if (!isRoot) {
      if (n.type === 'folder') folders += 1;
      else files += 1;
    }
    (n.children ?? []).forEach((c) => walk(c, false));
  };
  walk(root, true);
  return { files, folders };
}

export interface ExtensionSummary {
  key: string;
  label: string;
  count: number;
  color: string;
  accentText: string;
}

export function collectExtensionBreakdown(root: TreeNode): ExtensionSummary[] {
  const counts = new Map<string, ExtensionSummary>();
  const walk = (node: TreeNode) => {
    if (node.type === 'file') {
      const vis = getFileVisual(node.name);
      const key = vis.ext || '__none__';
      const label = vis.ext ? vis.displayExt : 'no ext';
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, {
          key,
          label,
          count: 1,
          color: vis.color,
          accentText: vis.accentText,
        });
      }
      return;
    }
    (node.children ?? []).forEach(walk);
  };
  walk(root);

  return Array.from(counts.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.label.localeCompare(b.label);
  });
}

export function filterTree(
  root: TreeNode,
  query: string,
  extFilter: string | null,
): TreeNode {
  const q = query.trim().toLowerCase();
  if (!q && !extFilter) return root;

  const filterNode = (node: TreeNode): TreeNode | null => {
    if (node.type === 'file') {
      const vis = getFileVisual(node.name);
      const key = vis.ext || '__none__';
      if (extFilter && key !== extFilter) return null;
      if (q) {
        const hay = `${node.name} ${vis.displayExt} ${vis.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) return null;
      }
      return node;
    }

    const filteredChildren = (node.children ?? [])
      .map(filterNode)
      .filter((c): c is TreeNode => c !== null);

    const folderMatchesQuery = !extFilter && q.length > 0 && node.name.toLowerCase().includes(q);
    if (filteredChildren.length > 0 || folderMatchesQuery) {
      return {
        ...node,
        expanded: true,
        children: filteredChildren,
      };
    }
    return null;
  };

  const nextChildren = (root.children ?? [])
    .map(filterNode)
    .filter((c): c is TreeNode => c !== null);

  return {
    ...root,
    expanded: true,
    children: nextChildren,
  };
}

export function exportASCII(root: TreeNode): string {
  const rootComment = root.comment ? `  # ${root.comment}` : '';
  let out = `${root.name}/${rootComment}\n`;
  const walk = (children: TreeNode[], prefix: string) => {
    children.forEach((child, idx) => {
      const isLast = idx === children.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      const suffix = child.type === 'folder' ? '/' : '';
      const commentPart = child.comment ? `  # ${child.comment}` : '';
      out += `${prefix}${connector}${child.name}${suffix}${commentPart}\n`;
      if (child.type === 'folder' && child.children?.length) {
        walk(child.children, prefix + (isLast ? '    ' : '│   '));
      }
    });
  };
  walk(root.children ?? [], '');
  return out.trimEnd();
}

interface ExportPalette {
  bg: string;
  text: string;
  muted: string;
  guide: string;
  border: string;
  folderFill: string;
  folderStroke: string;
  monochromeBadges: boolean;
  badgeBg: string;
  badgeFg: string;
}

function getExportPalette(theme: ExportTheme): ExportPalette {
  if (theme === 'dark') {
    return {
      bg: '#0d1117',
      text: '#e6edf3',
      muted: '#8b949e',
      guide: '#30363d',
      border: '#30363d',
      folderFill: '#d29922',
      folderStroke: '#bb8009',
      monochromeBadges: false,
      badgeBg: '#21262d',
      badgeFg: '#e6edf3',
    };
  }
  if (theme === 'minimal') {
    return {
      bg: '#fafafa',
      text: '#111827',
      muted: '#6b7280',
      guide: '#d1d5db',
      border: '#e5e7eb',
      folderFill: '#9ca3af',
      folderStroke: '#6b7280',
      monochromeBadges: true,
      badgeBg: '#e5e7eb',
      badgeFg: '#374151',
    };
  }
  return {
    bg: '#ffffff',
    text: '#1f2328',
    muted: '#656d76',
    guide: '#d0d7de',
    border: '#d0d7de',
    folderFill: '#dcb67a',
    folderStroke: '#b39366',
    monochromeBadges: false,
    badgeBg: '#f6f8fa',
    badgeFg: '#1f2328',
  };
}

export function exportHTML(root: TreeNode, theme: ExportTheme = 'light'): string {
  const pal = getExportPalette(theme);
  const build = (node: TreeNode): string => {
    const isFolder = node.type === 'folder';
    let icon: string;
    if (isFolder) {
      icon = `<span style="display:inline-block;width:28px;text-align:center">${node.expanded ? '📂' : '📁'}</span>`;
    } else {
      const badge = getExtBadge(node.name);
      const bg = pal.monochromeBadges ? pal.badgeBg : badge.bg;
      const fg = pal.monochromeBadges ? pal.badgeFg : badge.fg;
      icon = `<span style="display:inline-flex;align-items:center;justify-content:center;width:28px"><span style="display:inline-block;min-width:24px;text-align:center;font-size:8.5px;font-weight:700;padding:1px 3px;border-radius:3px;background:${bg};color:${fg};text-transform:uppercase;letter-spacing:.3px;line-height:1.25;font-family:ui-monospace,SFMono-Regular,Menlo,monospace">${escapeHtml(badge.label)}</span></span>`;
    }
    const commentHtml = node.comment
      ? `<span style="color:${pal.muted};font-size:11.5px;font-style:italic;margin-left:8px"># ${escapeHtml(node.comment)}</span>`
      : '';
    let out = `<div style="display:flex;align-items:center;gap:6px;padding:2px 8px;font-size:13px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;color:${pal.text};line-height:1.5">${icon}<span>${escapeHtml(node.name)}</span>${commentHtml}</div>`;
    if (isFolder && node.children?.length) {
      out += `<div style="margin-left:16px;border-left:1px solid ${pal.guide};padding-left:4px">${node.children.map(build).join('')}</div>`;
    }
    return out;
  };
  return `<div style="display:inline-block;background:${pal.bg};border:1px solid ${pal.border};padding:12px;border-radius:8px">${build(root)}</div>`;
}

export function exportSVG(root: TreeNode, theme: ExportTheme = 'light'): string {
  const pal = getExportPalette(theme);
  const rows: Array<{ node: TreeNode; depth: number }> = [];
  const walk = (node: TreeNode, depth: number) => {
    rows.push({ node, depth });
    if (node.type === 'folder' && node.expanded && node.children?.length) {
      node.children.forEach((c) => walk(c, depth + 1));
    }
  };
  walk(root, 0);

  const RH = 25;
  const IND = 20;
  const PAD = 16;
  const IW = 26;
  const GAP = 8;

  const maxRowPx = rows.length
    ? Math.max(
        ...rows.map((r) => {
          const commentLen = r.node.comment ? r.node.comment.length + 4 : 0;
          return r.depth * IND + (r.node.name.length + commentLen) * 7.4;
        }),
      )
    : 120;
  const width = Math.ceil(PAD * 2 + IW + GAP + maxRowPx + 44);
  const height = PAD * 2 + rows.length * RH;

  let body = `<rect width="100%" height="100%" rx="8" fill="${pal.bg}" stroke="${pal.border}" stroke-width="1"/>`;

  rows.forEach((r, i) => {
    const y = PAD + i * RH;
    const x = PAD + r.depth * IND;

    for (let d = 0; d < r.depth; d++) {
      const gx = PAD + d * IND + 9;
      body += `<line x1="${gx}" y1="${y}" x2="${gx}" y2="${y + RH}" stroke="${pal.guide}" stroke-width="1"/>`;
    }

    if (r.node.type === 'folder') {
      body += `<path d="M${x + 3},${y + 7} L${x + 3},${y + 6} Q${x + 3},${y + 5} ${x + 4},${y + 5} L${x + 10},${y + 5} L${x + 12},${y + 7} L${x + 22},${y + 7} L${x + 22},${y + 19} L${x + 3},${y + 19} Z" fill="${pal.folderFill}" stroke="${pal.folderStroke}" stroke-width="1"/>`;
    } else {
      const badge = getExtBadge(r.node.name);
      const bg = pal.monochromeBadges ? pal.badgeBg : badge.bg;
      const fg = pal.monochromeBadges ? pal.badgeFg : badge.fg;
      body += `<rect x="${x}" y="${y + 5.5}" width="${IW}" height="14" rx="3" fill="${bg}"/>`;
      const txt = escapeHtml(badge.label);
      const fs = badge.label.length >= 4 ? 7 : 8.5;
      body += `<text x="${x + IW / 2}" y="${y + RH / 2 + 0.5}" text-anchor="middle" dominant-baseline="middle" font-size="${fs}" font-weight="700" fill="${fg}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${txt}</text>`;
    }

    const nameX = x + IW + GAP;
    const commentSvg = r.node.comment
      ? `<tspan fill="${pal.muted}" font-size="11.5" font-style="italic">  # ${escapeHtml(r.node.comment)}</tspan>`
      : '';
    body += `<text x="${nameX}" y="${y + RH / 2}" text-anchor="start" dominant-baseline="middle" font-size="13" fill="${pal.text}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif">${escapeHtml(r.node.name)}${commentSvg}</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}

export function exportMarkdown(root: TreeNode): string {
  let out = `# ${root.name}\n\n`;
  if (root.comment) {
    out += `> ${root.comment}\n\n`;
  }
  const walk = (node: TreeNode, depth: number) => {
    (node.children ?? []).forEach((c) => {
      const indent = '  '.repeat(depth);
      const note = c.comment ? ` — *${c.comment}*` : '';
      if (c.type === 'folder') {
        out += `${indent}- 📁 **${c.name}/**${note}\n`;
        walk(c, depth + 1);
      } else {
        out += `${indent}- 📄 ${c.name}${note}\n`;
      }
    });
  };
  walk(root, 0);
  return out;
}

export function exportJSON(root: TreeNode): string {
  interface CleanNode {
    name: string;
    type: NodeType;
    comment?: string;
    children?: CleanNode[];
  }
  const clean = (n: TreeNode): CleanNode => {
    const o: CleanNode = { name: n.name, type: n.type };
    if (n.comment?.trim()) {
      o.comment = n.comment.trim();
    }
    if (n.type === 'folder') {
      o.children = (n.children ?? []).map(clean);
    }
    return o;
  };
  return JSON.stringify(clean(root), null, 2);
}

function escapePosixSingle(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

function escapePowerShellSingle(s: string): string {
  return `'${s.replace(/'/g, `''`)}'`;
}

function sanitizePathSegment(name: string): string {
  return name.replace(/[\\/]/g, '_').trim() || 'untitled';
}

export function exportBashScript(root: TreeNode): string {
  const lines: string[] = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    `# Scaffold for ${root.name}${root.comment ? ` — ${root.comment}` : ''}`,
    `mkdir -p ${escapePosixSingle(sanitizePathSegment(root.name))}`,
    `cd ${escapePosixSingle(sanitizePathSegment(root.name))}`,
    '',
  ];

  const walk = (node: TreeNode, trail: string[]) => {
    for (const c of node.children ?? []) {
      const rel = [...trail, sanitizePathSegment(c.name)].join('/');
      const note = c.comment ? ` # ${c.comment}` : '';
      if (c.type === 'folder') {
        lines.push(`mkdir -p ${escapePosixSingle(rel)}${note}`);
        walk(c, [...trail, sanitizePathSegment(c.name)]);
      } else {
        lines.push(`touch ${escapePosixSingle(rel)}${note}`);
      }
    }
  };

  walk(root, []);
  return lines.join('\n');
}

export function exportPowerShellScript(root: TreeNode): string {
  const safeRoot = sanitizePathSegment(root.name);
  const lines: string[] = [
    `# PowerShell scaffold for ${root.name}${root.comment ? ` — ${root.comment}` : ''}`,
    "$ErrorActionPreference = 'Stop'",
    '',
    `New-Item -ItemType Directory -Force -Path ${escapePowerShellSingle(safeRoot)} | Out-Null`,
    `Push-Location ${escapePowerShellSingle(safeRoot)}`,
    'try {',
  ];

  const walk = (node: TreeNode, trail: string[]) => {
    for (const c of node.children ?? []) {
      const rel = [...trail, sanitizePathSegment(c.name)].join('/');
      const note = c.comment ? ` # ${c.comment}` : '';
      if (c.type === 'folder') {
        lines.push(`  New-Item -ItemType Directory -Force -Path ${escapePowerShellSingle(rel)} | Out-Null${note}`);
        walk(c, [...trail, sanitizePathSegment(c.name)]);
      } else {
        lines.push(`  New-Item -ItemType File -Force -Path ${escapePowerShellSingle(rel)} | Out-Null${note}`);
      }
    }
  };

  walk(root, []);
  lines.push('} finally {', '  Pop-Location', '}');
  return lines.join('\n');
}

export function getExportContent(
  root: TreeNode,
  format: ExportFormat,
  theme: ExportTheme = 'light',
): string {
  switch (format) {
    case 'ascii':
      return exportASCII(root);
    case 'html':
      return exportHTML(root, theme);
    case 'svg':
      return exportSVG(root, theme);
    case 'md':
      return exportMarkdown(root);
    case 'json':
      return exportJSON(root);
    case 'sh':
      return exportBashScript(root);
    case 'ps1':
      return exportPowerShellScript(root);
  }
}

// Pure zero-dependency CRC32 + Store-method ZIP builder for empty directory/file skeletons
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildSkeletonZip(root: TreeNode): Uint8Array {
  const encoder = new TextEncoder();
  const rootSeg = sanitizePathSegment(root.name);

  interface ZipEntry {
    nameBytes: Uint8Array;
    isDir: boolean;
    crc: number;
    offset: number;
  }

  const rawEntries: Array<{ path: string; isDir: boolean }> = [
    { path: `${rootSeg}/`, isDir: true },
  ];

  const walk = (node: TreeNode, trail: string[]) => {
    for (const c of node.children ?? []) {
      const seg = sanitizePathSegment(c.name);
      const rel = [...trail, seg].join('/');
      if (c.type === 'folder') {
        rawEntries.push({ path: `${rel}/`, isDir: true });
        walk(c, [...trail, seg]);
      } else {
        rawEntries.push({ path: rel, isDir: false });
      }
    }
  };
  walk(root, [rootSeg]);

  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  const emptyData = new Uint8Array(0);
  const emptyCrc = crc32(emptyData);

  const entries: ZipEntry[] = [];
  for (const item of rawEntries) {
    const nameBytes = encoder.encode(item.path);
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const view = new DataView(localHeader.buffer);
    view.setUint32(0, 0x04034b50, true); // Local file header signature
    view.setUint16(4, 20, true); // Version needed (2.0)
    view.setUint16(6, 0x0800, true); // UTF-8 filename flag
    view.setUint16(8, 0, true); // Compression: Store (0)
    view.setUint16(10, dosTime, true);
    view.setUint16(12, dosDate, true);
    view.setUint32(14, emptyCrc, true);
    view.setUint32(18, 0, true); // Compressed size
    view.setUint32(22, 0, true); // Uncompressed size
    view.setUint16(26, nameBytes.length, true);
    view.setUint16(28, 0, true); // Extra length
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader);
    entries.push({ nameBytes, isDir: item.isDir, crc: emptyCrc, offset });
    offset += localHeader.length;
  }

  let centralSize = 0;
  for (const entry of entries) {
    const ch = new Uint8Array(46 + entry.nameBytes.length);
    const view = new DataView(ch.buffer);
    view.setUint32(0, 0x02014b50, true); // Central directory header signature
    view.setUint16(4, 20, true); // Version made by
    view.setUint16(6, 20, true); // Version needed
    view.setUint16(8, 0x0800, true); // UTF-8 flag
    view.setUint16(10, 0, true); // Store
    view.setUint16(12, dosTime, true);
    view.setUint16(14, dosDate, true);
    view.setUint32(16, entry.crc, true);
    view.setUint32(20, 0, true);
    view.setUint32(24, 0, true);
    view.setUint16(28, entry.nameBytes.length, true);
    view.setUint16(30, 0, true);
    view.setUint16(32, 0, true);
    view.setUint16(34, 0, true);
    view.setUint16(36, 0, true);
    view.setUint32(38, entry.isDir ? 0x10 : 0x00, true); // External attributes
    view.setUint32(42, entry.offset, true);
    ch.set(entry.nameBytes, 46);
    centralChunks.push(ch);
    centralSize += ch.length;
  }

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054b50, true); // End of central directory
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, entries.length, true);
  eocdView.setUint16(10, entries.length, true);
  eocdView.setUint32(12, centralSize, true);
  eocdView.setUint32(16, offset, true);
  eocdView.setUint16(20, 0, true);

  const out = new Uint8Array(offset + centralSize + eocd.length);
  let cursor = 0;
  for (const chunk of localChunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  for (const chunk of centralChunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  out.set(eocd, cursor);
  return out;
}

export const DEFAULT_IGNORED_SEGMENTS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.wrangler',
  '.cache',
  '__pycache__',
  '.venv',
  'venv',
  'target',
]);

export interface PathImportEntry {
  path: string;
  type: 'file' | 'folder';
}

export function buildTreeFromPaths(
  rootName: string,
  entries: PathImportEntry[],
  nextId: () => string,
  options: { ignoreNoise?: boolean } = {},
): TreeNode {
  const ignoreNoise = options.ignoreNoise ?? true;
  const root = makeFolder(rootName.trim() || 'imported-project', nextId, [], true);

  for (const entry of entries) {
    const cleanPath = entry.path.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    if (!cleanPath) continue;
    const segments = cleanPath.split('/').filter((s) => s.length > 0 && s !== '.');
    if (segments.length === 0) continue;
    if (ignoreNoise && segments.some((seg) => DEFAULT_IGNORED_SEGMENTS.has(seg))) {
      continue;
    }

    let current = root;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const isLast = i === segments.length - 1;
      const isFolder = !isLast || entry.type === 'folder';

      current.children = current.children ?? [];
      if (isFolder) {
        let folder = current.children.find(
          (c) => c.type === 'folder' && c.name === seg,
        );
        if (!folder) {
          folder = makeFolder(seg, nextId, [], i < 1);
          current.children.push(folder);
        }
        current = folder;
      } else {
        const exists = current.children.some(
          (c) => c.type === 'file' && c.name === seg,
        );
        if (!exists) {
          current.children.push(makeFile(seg, nextId));
        }
      }
    }
  }

  return sortTreeAlphabetically(root);
}

const GITHUB_SEGMENT_RE = /^[A-Za-z0-9_.-]{1,100}$/;
const GITHUB_BRANCH_RE = /^[A-Za-z0-9_./-]{1,120}$/;

function isValidGitHubBranch(branch: string): boolean {
  return (
    GITHUB_BRANCH_RE.test(branch) &&
    !branch.includes('..') &&
    !branch.startsWith('/') &&
    !branch.endsWith('/')
  );
}

export function parseGitHubRepoInput(
  rawInput: string,
): { owner: string; repo: string; branch?: string } | null {
  let trimmed = rawInput.trim();
  if (!trimmed) return null;

  let branch: string | undefined;
  const atIdx = trimmed.lastIndexOf('@');
  if (atIdx > 0 && !trimmed.startsWith('http')) {
    branch = trimmed.slice(atIdx + 1).trim() || undefined;
    trimmed = trimmed.slice(0, atIdx).trim();
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      if (url.hostname.toLowerCase() !== 'github.com') return null;
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length < 2) return null;
      const owner = parts[0];
      const repo = parts[1].replace(/\.git$/i, '');
      if (!branch && parts[2] === 'tree' && parts[3]) {
        branch = parts.slice(3).join('/');
      }
      if (!GITHUB_SEGMENT_RE.test(owner) || !GITHUB_SEGMENT_RE.test(repo)) return null;
      if (branch && !isValidGitHubBranch(branch)) return null;
      return { owner, repo, branch };
    } catch {
      return null;
    }
  }

  const parts = trimmed.replace(/^\/+|\/+$/g, '').split('/');
  if (parts.length !== 2) return null;
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');
  if (!GITHUB_SEGMENT_RE.test(owner) || !GITHUB_SEGMENT_RE.test(repo)) return null;
  if (branch && !isValidGitHubBranch(branch)) return null;
  return { owner, repo, branch };
}

export function addDocsToFolders(
  root: TreeNode,
  nextId: () => string,
  targetFolderId?: string,
  docNames: readonly string[] = ['README.md', 'MANIFEST.md'],
): { root: TreeNode; addedCount: number; folderCount: number } {
  const next = cloneTree(root);
  const startLookup = targetFolderId ? findNode(next, targetFolderId) : { node: next, parent: null };
  const startNode =
    startLookup && startLookup.node.type === 'folder' ? startLookup.node : next;

  let addedCount = 0;
  let folderCount = 0;

  const walk = (folder: TreeNode, isStartNode: boolean) => {
    const folderKey = folder.name.trim().toLowerCase();
    if (!isStartNode && DEFAULT_IGNORED_SEGMENTS.has(folderKey)) {
      return;
    }

    folder.children = folder.children ?? [];
    const existingNames = new Set(
      folder.children.map((c) => c.name.trim().toLowerCase()),
    );

    let addedHere = 0;
    for (const docName of docNames) {
      const clean = docName.trim();
      if (!clean) continue;
      if (!existingNames.has(clean.toLowerCase())) {
        folder.children.push(makeFile(clean, nextId));
        existingNames.add(clean.toLowerCase());
        addedCount += 1;
        addedHere += 1;
      }
    }
    if (addedHere > 0) {
      folderCount += 1;
    }

    for (const child of folder.children) {
      if (child.type === 'folder') {
        walk(child, false);
      }
    }
  };

  // Also guard if user explicitly targeted an ignored subfolder
  if (
    startNode.id !== next.id &&
    DEFAULT_IGNORED_SEGMENTS.has(startNode.name.trim().toLowerCase())
  ) {
    return { root, addedCount: 0, folderCount: 0 };
  }

  walk(startNode, true);
  if (addedCount === 0) {
    return { root, addedCount: 0, folderCount: 0 };
  }
  return { root: next, addedCount, folderCount };
}


