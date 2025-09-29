
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { ApiItem } from './types';

export async function loadApiItems(context: vscode.ExtensionContext): Promise<ApiItem[]> {
  const p = vscode.Uri.file(path.join(context.extensionPath, 'data', 'ags-api.json'));
  try {
    const buf = await vscode.workspace.fs.readFile(p);
    const raw = new TextDecoder('utf-8').decode(buf);
    const json = JSON.parse(raw);
    const arr: any[] = Array.isArray(json) ? json : (Array.isArray(json.items) ? json.items : []);
    return arr as ApiItem[];
  } catch (e) {
    console.error('Failed to load AGS API JSON:', e);
    return [];
  }
}

export function toCompletion(item: ApiItem): vscode.CompletionItem {
  const kindMap: Record<string, vscode.CompletionItemKind> = {
    'Function': vscode.CompletionItemKind.Function,
    'function': vscode.CompletionItemKind.Function,
    'Method': vscode.CompletionItemKind.Method,
    'method': vscode.CompletionItemKind.Method,
    'Property': vscode.CompletionItemKind.Property,
    'property': vscode.CompletionItemKind.Property,
  };
  const ci = new vscode.CompletionItem(item.label, kindMap[item.kind ?? 'Function'] ?? vscode.CompletionItemKind.Function);
  if (item.insertText) ci.insertText = new vscode.SnippetString(item.insertText);
  if (item.detail) ci.detail = item.detail;
  if (item.documentation || item.detail || item.url || item.link) {
    const md = new vscode.MarkdownString(undefined, true);
    if (item.detail) md.appendCodeblock(item.detail, 'agsscript');
    if (item.documentation) md.appendMarkdown('\n' + item.documentation);
    const href = item.url ?? item.link;
    if (href) md.appendMarkdown(`\n\n[Open manual](${href})`);
    md.isTrusted = true;
    ci.documentation = md;
  }
  ci.sortText = '1_' + item.label.toLowerCase();
  ci.commitCharacters = ['('];
  return ci;
}

export function makeHover(item: ApiItem): vscode.Hover {
  const md = new vscode.MarkdownString(undefined, true);
  if (item.receiver) md.appendMarkdown(`**${item.receiver}.**\n\n`);
  if (item.detail) md.appendCodeblock(item.detail, 'agsscript');
  if (item.documentation) md.appendMarkdown('\n' + item.documentation);
  const href = item.url ?? item.link;
  if (href) md.appendMarkdown(`\n\n[Open manual](${href})`);
  md.isTrusted = true;
  return new vscode.Hover(md);
}
