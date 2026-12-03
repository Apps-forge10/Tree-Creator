import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROJECT_TEMPLATES,
  addByPath,
  addChildNode,
  addDocsToFolders,
  buildSkeletonZip,
  buildTreeFromPaths,
  collectExtensionBreakdown,
  countTreeStats,
  createIdGenerator,
  createInitialTree,
  darkenHexForLightBg,
  duplicateNode,
  duplicateNodes,
  expandAllNodes,
  exportASCII,
  exportBashScript,
  exportHTML,
  exportJSON,
  exportMarkdown,
  exportPowerShellScript,
  exportSVG,
  filterTopLevelIds,
  filterTree,
  findNode,
  getAllFolders,
  getContrastColor,
  getExt,
  getExtBadge,
  getFileVisual,
  getNodePath,
  getVisibleNodeIds,
  indentNode,
  isDescendant,
  lightenHexForDarkBg,
  moveNode,
  moveNodeToRootEnd,
  moveNodesToFolder,
  nudgeNodeVertical,
  outdentNode,
  parseGitHubRepoInput,
  parseTextToNodes,
  removeNode,
  removeNodes,
  renameNode,
  resolveAddTargetFolderId,
  setNodeComment,
  sortFolderChildren,
  sortTreeAlphabetically,
  toggleFolderExpanded,
} from './treeEngine';

test('createInitialTree creates expected default project structure', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);

  assert.equal(root.name, 'my-project');
  assert.equal(root.type, 'folder');
  assert.equal(root.children?.length, 4);

  const stats = countTreeStats(root);
  assert.equal(stats.folders, 3);
  assert.equal(stats.files, 7);
});

test('getExt and getContrastColor handle regular, dotfile, and 3-digit hex values', () => {
  assert.equal(getExt('Header.jsx'), 'jsx');
  assert.equal(getExt('.gitignore'), 'gitignore');
  assert.equal(getExt('Dockerfile'), 'dockerfile');
  assert.equal(getExt('README'), '');

  assert.equal(getContrastColor('#555'), '#ffffff');
  assert.equal(getContrastColor('#f1e05a'), '#1f2328');
  assert.equal(getContrastColor('#3178c6'), '#ffffff');
});

test('addChildNode, renameNode, duplicateNode, and removeNode mutate tree immutably', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);
  const srcNode = root.children![0];

  const targetId = resolveAddTargetFolderId(root, srcNode.id);
  assert.equal(targetId, srcNode.id);

  const { root: added, createdNode } = addChildNode(root, targetId, 'file', nextId);
  assert.equal(createdNode.name, 'new-file.txt');
  assert.equal(added.children![0].children!.some((c) => c.id === createdNode.id), true);
  assert.equal(root.children![0].children!.some((c) => c.id === createdNode.id), false);

  const renamed = renameNode(added, createdNode.id, 'utils.ts');
  assert.equal(findNode(renamed, createdNode.id)?.node.name, 'utils.ts');

  const { root: duplicated, duplicatedId } = duplicateNode(renamed, createdNode.id, nextId);
  assert.ok(duplicatedId);
  assert.equal(findNode(duplicated, duplicatedId)?.node.name, 'utils-copy.ts');

  const removed = removeNode(duplicated, createdNode.id);
  assert.equal(findNode(removed, createdNode.id), null);
});

test('moveNode supports before, after, inside, and blocks dropping folder into descendant', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);
  const srcFolder = root.children![0];
  const componentsFolder = srcFolder.children![2];
  const readmeFile = root.children![3];

  assert.equal(isDescendant(srcFolder, componentsFolder.id), true);
  const blocked = moveNode(root, srcFolder.id, componentsFolder.id, 'inside');
  assert.equal(findNode(blocked, srcFolder.id)?.parent?.id, root.id);

  const publicFolder = root.children![1];
  const movedInside = moveNode(root, readmeFile.id, publicFolder.id, 'inside');
  assert.equal(findNode(movedInside, readmeFile.id)?.parent?.id, publicFolder.id);

  const movedBefore = moveNode(movedInside, readmeFile.id, srcFolder.id, 'before');
  assert.equal(movedBefore.children![0].id, readmeFile.id);

  const movedEnd = moveNodeToRootEnd(movedInside, readmeFile.id);
  assert.equal(movedEnd.children![movedEnd.children!.length - 1].id, readmeFile.id);
});

test('keyboard reorder: nudgeNodeVertical, indentNode, outdentNode, and getVisibleNodeIds', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);

  const visibleBefore = getVisibleNodeIds(root);
  assert.equal(visibleBefore.length, 10);

  // Move package.json (index 2 at root) up -> index 1
  const pkgId = root.children![2].id;
  const nudgedUp = nudgeNodeVertical(root, pkgId, 'up');
  assert.equal(nudgedUp.children![1].id, pkgId);

  // Indent package.json into previous sibling folder (src at index 0)
  const nudgedTop = nudgeNodeVertical(nudgedUp, pkgId, 'up'); // wait, now index 0 can't indent, test index 1 into index 0
  assert.equal(nudgedTop.children![0].id, pkgId);
  const indented = indentNode(nudgedUp, pkgId); // nudgedUp has src at 0, pkg at 1
  assert.equal(findNode(indented, pkgId)?.parent?.name, 'src');

  // Outdent back to root right after src
  const outdented = outdentNode(indented, pkgId);
  assert.equal(findNode(outdented, pkgId)?.parent?.id, root.id);
  assert.equal(outdented.children![1].id, pkgId);
});

test('addByPath creates nested folders and comma-separated files cleanly', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);

  const res1 = addByPath(root, root.id, 'src/hooks/useAuth.ts, src/hooks/useFetch.ts', nextId);
  assert.equal(res1.createdCount, 3); // hooks folder + 2 files
  const srcFolder = res1.root.children![0];
  const hooks = srcFolder.children!.find((c) => c.name === 'hooks');
  assert.ok(hooks);
  assert.equal(hooks.type, 'folder');
  assert.equal(hooks.children?.length, 2);

  const res2 = addByPath(res1.root, root.id, 'assets/icons/', nextId);
  const assets = res2.root.children!.find((c) => c.name === 'assets');
  assert.ok(assets);
  assert.equal(assets.children![0].name, 'icons');
  assert.equal(assets.children![0].type, 'folder');
});

test('sortTreeAlphabetically, sortFolderChildren, and getNodePath work accurately', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);
  const sorted = sortTreeAlphabetically(root);
  const rootNames = sorted.children!.map((c) => c.name);
  assert.deepEqual(rootNames, ['public', 'src', 'package.json', 'README.md']);

  const srcFolder = root.children![0];
  const sortedSrcOnly = sortFolderChildren(root, srcFolder.id);
  assert.deepEqual(
    sortedSrcOnly.children![0].children!.map((c) => c.name),
    ['components', 'index.js', 'styles.css'],
  );
  // Root order untouched when sorting only src
  assert.equal(sortedSrcOnly.children![0].name, 'src');

  const headerId = srcFolder.children![2].children![0].id;
  assert.equal(getNodePath(root, headerId), 'src/components/Header.jsx');
  assert.equal(getNodePath(root, root.id), 'my-project');
});

test('parseTextToNodes parses ASCII tree, slash paths, and JSON', () => {
  const nextId = createIdGenerator();

  const ascii = `demo-app/
├── src/
│   ├── index.ts
│   └── App.tsx
└── package.json`;
  const parsedAscii = parseTextToNodes(ascii, nextId);
  assert.equal(parsedAscii.rootName, 'demo-app');
  assert.equal(parsedAscii.nodes.length, 2);
  assert.equal(parsedAscii.nodes[0].name, 'src');
  assert.equal(parsedAscii.nodes[0].children?.length, 2);

  const slashPaths = `api/routes.ts\napi/server.ts\nREADME.md`;
  const parsedPaths = parseTextToNodes(slashPaths, nextId);
  assert.equal(parsedPaths.nodes.length, 2);
  assert.equal(parsedPaths.nodes[0].name, 'api');
  assert.equal(parsedPaths.nodes[0].children?.length, 2);

  const jsonInput = JSON.stringify({
    name: 'json-app',
    type: 'folder',
    children: [{ name: 'main.py', type: 'file' }],
  });
  const parsedJson = parseTextToNodes(jsonInput, nextId);
  assert.equal(parsedJson.rootName, 'json-app');
  assert.equal(parsedJson.nodes[0].name, 'main.py');
});

test('expandAllNodes, toggleFolderExpanded, and all exporters including ASCII work', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);

  const collapsed = expandAllNodes(root, false);
  assert.equal(collapsed.children![0].expanded, false);
  assert.equal(getVisibleNodeIds(collapsed).length, 4);

  const toggled = toggleFolderExpanded(collapsed, collapsed.children![0].id);
  assert.equal(toggled.children![0].expanded, true);

  const ascii = exportASCII(root);
  assert.ok(ascii.startsWith('my-project/\n'));
  assert.ok(ascii.includes('├── src/'));
  assert.ok(ascii.includes('└── README.md'));

  const html = exportHTML(root);
  assert.ok(html.includes('Header.jsx'));

  const svg = exportSVG(root);
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.endsWith('</svg>'));

  const md = exportMarkdown(root);
  assert.ok(md.startsWith('# my-project\n\n'));

  const json = JSON.parse(exportJSON(root));
  assert.equal(json.name, 'my-project');

  assert.ok(PROJECT_TEMPLATES.length >= 4);
});

test('universal extension resolution, deterministic fallback, breakdown, and tree filtering work', () => {
  // Known special filenames and compound suffixes
  assert.equal(getFileVisual('Dockerfile.prod').category, 'docker');
  assert.equal(getFileVisual('.env.local').category, 'env');
  assert.equal(getFileVisual('users.test.ts').category, 'test');
  assert.equal(getFileVisual('types.d.ts').shortLabel, 'DTS');
  assert.equal(getFileVisual('schema.prisma').category, 'database');
  assert.equal(getFileVisual('App.tsx').category, 'react');
  assert.equal(getFileVisual('Makefile').category, 'shell');

  // Any completely custom extension gets deterministic non-gray color and clean shortLabel
  const customA = getFileVisual('model.mycustomext');
  const customB = getFileVisual('other.mycustomext');
  assert.equal(customA.ext, 'mycustomext');
  assert.equal(customA.shortLabel, 'MYCU');
  assert.equal(customA.color, customB.color);
  assert.notEqual(customA.color, '#8b949e');

  // No extension
  assert.equal(getFileVisual('NOTES').shortLabel, 'FILE');
  assert.equal(getExtBadge('package.json').label, 'JSON');

  // Bright yellow darkened cleanly for light backgrounds
  assert.notEqual(darkenHexForLightBg('#f1e05a'), '#f1e05a');

  // Breakdown and filtering
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);
  const breakdown = collectExtensionBreakdown(root);
  assert.equal(breakdown[0].key, 'jsx');
  assert.equal(breakdown[0].count, 2);

  const onlyJsx = filterTree(root, '', 'jsx');
  assert.equal(countTreeStats(onlyJsx).files, 2);
  assert.equal(onlyJsx.children!.length, 1); // only src remains
  assert.equal(onlyJsx.children![0].children!.length, 1); // only components remains

  const byText = filterTree(root, 'package', null);
  assert.equal(countTreeStats(byText).files, 1);
  assert.equal(byText.children![0].name, 'package.json');
});

test('inline comments persist across exports and ASCII/JSON re-parsing', () => {
  const nextId = createIdGenerator();
  const initial = createInitialTree(nextId);
  const pkgId = initial.children![2].id;
  const commented = setNodeComment(initial, pkgId, 'Project dependencies');

  assert.equal(findNode(commented, pkgId)?.node.comment, 'Project dependencies');

  const ascii = exportASCII(commented);
  assert.ok(ascii.includes('package.json  # Project dependencies'));

  const md = exportMarkdown(commented);
  assert.ok(md.includes('package.json — *Project dependencies*'));

  const htmlDark = exportHTML(commented, 'dark');
  assert.ok(htmlDark.includes('#0d1117'));
  assert.ok(htmlDark.includes('# Project dependencies'));

  const svgMinimal = exportSVG(commented, 'minimal');
  assert.ok(svgMinimal.includes('#fafafa'));
  assert.ok(svgMinimal.includes('# Project dependencies'));

  const jsonParsed = parseTextToNodes(exportJSON(commented), nextId);
  const parsedPkg = jsonParsed.nodes.find((n) => n.name === 'package.json');
  assert.equal(parsedPkg?.comment, 'Project dependencies');

  const asciiParsed = parseTextToNodes(ascii, nextId);
  const parsedAsciiPkg = asciiParsed.nodes.find((n) => n.name === 'package.json');
  assert.equal(parsedAsciiPkg?.comment, 'Project dependencies');

  const cleared = setNodeComment(commented, pkgId, '   ');
  assert.equal(findNode(cleared, pkgId)?.node.comment, undefined);
});

test('bash, powershell scaffolds, and pure skeleton ZIP archive generate valid outputs', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);
  const pkgId = root.children![2].id;
  const commented = setNodeComment(root, pkgId, 'npm manifest');

  const sh = exportBashScript(commented);
  assert.ok(sh.startsWith('#!/usr/bin/env bash'));
  assert.ok(sh.includes("mkdir -p 'src'"));
  assert.ok(sh.includes("touch 'package.json' # npm manifest"));

  const ps1 = exportPowerShellScript(commented);
  assert.ok(ps1.includes("New-Item -ItemType Directory -Force -Path 'src'"));
  assert.ok(ps1.includes("New-Item -ItemType File -Force -Path 'package.json' | Out-Null # npm manifest"));

  const zip = buildSkeletonZip(commented);
  // Local file header PK\x03\x04
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);
  // End of central directory PK\x05\x06 at end (-22 bytes)
  const eocdOffset = zip.length - 22;
  assert.equal(zip[eocdOffset], 0x50);
  assert.equal(zip[eocdOffset + 1], 0x4b);
  assert.equal(zip[eocdOffset + 2], 0x05);
  assert.equal(zip[eocdOffset + 3], 0x06);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  // 1 root + 3 folders + 7 files = 11 entries
  assert.equal(view.getUint16(eocdOffset + 8, true), 11);
});

test('batch operations filter redundant descendants, duplicate, move to folder, and remove safely', () => {
  const nextId = createIdGenerator();
  const root = createInitialTree(nextId);
  const srcFolder = root.children![0];
  const headerFile = srcFolder.children![2].children![0];
  const publicFolder = root.children![1];
  const pkgFile = root.children![2];
  const readmeFile = root.children![3];

  // Selecting both src and its descendant Header.jsx deduplicates to [src]
  const topIds = filterTopLevelIds(root, [headerFile.id, srcFolder.id, readmeFile.id]);
  assert.deepEqual(topIds, [srcFolder.id, readmeFile.id]);

  // Duplicate multiple items
  const dupRes = duplicateNodes(root, [pkgFile.id, readmeFile.id], nextId);
  assert.equal(dupRes.duplicatedIds.length, 2);
  assert.equal(countTreeStats(dupRes.root).files, 9);

  // Move multiple items into public/ (while blocking moving src into itself)
  const moved = moveNodesToFolder(root, [pkgFile.id, readmeFile.id], publicFolder.id);
  const publicAfter = findNode(moved, publicFolder.id)?.node;
  assert.equal(publicAfter?.children?.length, 3);

  // Remove multiple items
  const removed = removeNodes(moved, [pkgFile.id, readmeFile.id]);
  assert.equal(findNode(removed, pkgFile.id), null);
  assert.equal(findNode(removed, readmeFile.id), null);

  // Folder list includes root + subfolders
  const folders = getAllFolders(root);
  assert.equal(folders.length, 4);
  assert.equal(folders[0].path, 'my-project/');
});

test('buildTreeFromPaths, parseGitHubRepoInput, and lightenHexForDarkBg work accurately', () => {
  const nextId = createIdGenerator();
  const tree = buildTreeFromPaths(
    'repo-demo',
    [
      { path: 'node_modules/pkg/index.js', type: 'file' },
      { path: '.git/HEAD', type: 'file' },
      { path: 'src/App.tsx', type: 'file' },
      { path: 'src/components', type: 'folder' },
      { path: 'README.md', type: 'file' },
    ],
    nextId,
    { ignoreNoise: true },
  );
  assert.equal(tree.name, 'repo-demo');
  assert.equal(countTreeStats(tree).files, 2);
  assert.equal(countTreeStats(tree).folders, 2);

  assert.deepEqual(parseGitHubRepoInput('facebook/react'), {
    owner: 'facebook',
    repo: 'react',
    branch: undefined,
  });
  assert.deepEqual(parseGitHubRepoInput('https://github.com/vercel/next.js/tree/canary'), {
    owner: 'vercel',
    repo: 'next.js',
    branch: 'canary',
  });
  assert.deepEqual(parseGitHubRepoInput('acme/app@feat/cf-pages'), {
    owner: 'acme',
    repo: 'app',
    branch: 'feat/cf-pages',
  });
  assert.equal(parseGitHubRepoInput('acme/app@../bad'), null);
  assert.equal(parseGitHubRepoInput('acme/app@/main'), null);
  assert.equal(parseGitHubRepoInput('acme/app@main/'), null);
  assert.equal(parseGitHubRepoInput('https://evil.com/foo/bar'), null);

  assert.notEqual(lightenHexForDarkBg('#000080'), '#000080');
});

test('addDocsToFolders adds README.md and MANIFEST.md across folders, skips external dirs, and avoids duplicates', () => {
  const nextId = createIdGenerator();
  const base = createInitialTree(nextId);
  // Add external/runtime folders that should be skipped
  const withExternal = addByPath(
    base,
    base.id,
    'node_modules/pkg/index.js, .venv/bin/python',
    nextId,
  ).root;

  // First pass: root has README.md already (needs MANIFEST.md), src/components/public each need both (1 + 2 + 2 + 2 = 7 files across 4 folders)
  const firstPass = addDocsToFolders(withExternal, nextId);
  assert.equal(firstPass.addedCount, 7);
  assert.equal(firstPass.folderCount, 4);

  // Verify root has MANIFEST.md and only 1 README.md
  const rootReadmes = firstPass.root.children!.filter((c) => c.name.toLowerCase() === 'readme.md');
  assert.equal(rootReadmes.length, 1);
  assert.ok(firstPass.root.children!.some((c) => c.name === 'MANIFEST.md'));

  // Verify nested folder got both files
  const components = findNode(firstPass.root, base.children![0].children![2].id)?.node;
  assert.ok(components?.children?.some((c) => c.name === 'README.md'));
  assert.ok(components?.children?.some((c) => c.name === 'MANIFEST.md'));

  // Verify external folders were skipped
  const nodeModules = firstPass.root.children!.find((c) => c.name === 'node_modules');
  const dotVenv = firstPass.root.children!.find((c) => c.name === '.venv');
  assert.equal(nodeModules?.children?.some((c) => c.name === 'README.md'), false);
  assert.equal(dotVenv?.children?.some((c) => c.name === 'MANIFEST.md'), false);

  // Second pass: completely idempotent
  const secondPass = addDocsToFolders(firstPass.root, nextId);
  assert.equal(secondPass.addedCount, 0);
  assert.equal(secondPass.folderCount, 0);
  assert.equal(secondPass.root, firstPass.root);
});


