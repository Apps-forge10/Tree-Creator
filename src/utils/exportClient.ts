import { ExportFormat, ExportTheme, TreeNode, exportJSON, exportSVG, parseTextToNodes } from './treeEngine';

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  downloadBlob(new Blob([content], { type: mimeType }), filename);
}

export function getDownloadFilename(rootName: string, format: ExportFormat | 'png' | 'zip'): string {
  const slug =
    rootName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project-tree';
  switch (format) {
    case 'ascii':
      return `${slug}-tree.txt`;
    case 'html':
      return `${slug}-tree.html`;
    case 'svg':
      return `${slug}-tree.svg`;
    case 'md':
      return `${slug}-tree.md`;
    case 'json':
      return `${slug}-tree.json`;
    case 'sh':
      return `create-${slug}.sh`;
    case 'ps1':
      return `create-${slug}.ps1`;
    case 'png':
      return `${slug}-tree.png`;
    case 'zip':
      return `${slug}-skeleton.zip`;
  }
}

export function getExportMimeType(format: ExportFormat): string {
  switch (format) {
    case 'html':
      return 'text/html;charset=utf-8';
    case 'svg':
      return 'image/svg+xml;charset=utf-8';
    case 'md':
      return 'text/markdown;charset=utf-8';
    case 'json':
      return 'application/json;charset=utf-8';
    case 'sh':
      return 'text/x-shellscript;charset=utf-8';
    case 'ps1':
      return 'text/plain;charset=utf-8';
    case 'ascii':
    default:
      return 'text/plain;charset=utf-8';
  }
}

export async function svgToPngBlob(
  root: TreeNode,
  theme: ExportTheme = 'light',
  scale = 2,
): Promise<Blob> {
  const svgString = exportSVG(root, theme);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to render SVG image'));
      image.src = svgUrl;
    });

    const width = Math.max(1, img.naturalWidth || img.width || 600);
    const height = Math.max(1, img.naturalHeight || img.height || 300);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });
    if (!pngBlob) {
      throw new Error('Failed to encode PNG');
    }
    return pngBlob;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function encodeShareHash(root: TreeNode): Promise<string> {
  const json = exportJSON(root);
  const rawBytes = new TextEncoder().encode(json);

  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      await writer.write(rawBytes);
      await writer.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      return `z.${bytesToBase64Url(compressed)}`;
    } catch {
      // Fall back to plain base64url
    }
  }
  return `p.${bytesToBase64Url(rawBytes)}`;
}

export async function decodeShareHash(
  payload: string,
  nextId: () => string,
): Promise<TreeNode | null> {
  try {
    const clean = payload.trim();
    if (!clean) return null;

    let jsonText: string;
    if (clean.startsWith('z.') && typeof DecompressionStream !== 'undefined') {
      const compressed = base64UrlToBytes(clean.slice(2));
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      const copy = new Uint8Array(compressed.byteLength);
      copy.set(compressed);
      await writer.write(copy);
      await writer.close();
      const raw = new Uint8Array(await new Response(ds.readable).arrayBuffer());
      jsonText = new TextDecoder().decode(raw);
    } else if (clean.startsWith('p.')) {
      const raw = base64UrlToBytes(clean.slice(2));
      jsonText = new TextDecoder().decode(raw);
    } else {
      const raw = base64UrlToBytes(clean);
      jsonText = new TextDecoder().decode(raw);
    }

    const parsed = parseTextToNodes(jsonText, nextId);
    if (!parsed.rootName && parsed.nodes.length === 0) return null;
    return {
      id: nextId(),
      type: 'folder',
      name: parsed.rootName || 'shared-project',
      expanded: true,
      children: parsed.nodes,
    };
  } catch {
    return null;
  }
}
