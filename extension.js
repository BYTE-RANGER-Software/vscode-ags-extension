
const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

/**
 * Load API items from data/ags-api.json
 */
function loadApi(context) {
  const p = path.join(context.extensionPath, 'data', 'ags-api.json');
  try {
    const raw = fs.readFileSync(p, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load AGS API JSON:', e);
    return [];
  }
}

function toCompletion(item) {
  const ci = new vscode.CompletionItem(item.label, vscode.CompletionItemKind[item.kind] || vscode.CompletionItemKind.Function);
  if (item.insertText) {
    ci.insertText = new vscode.SnippetString(item.insertText);
  }
  if (item.detail) ci.detail = item.detail;
  if (item.documentation) {
    const md = new vscode.MarkdownString();
    md.appendCodeblock(item.detail || item.label, 'agsscript');
    md.appendMarkdown('\n\n' + item.documentation);
    if (item.url) {
      md.appendMarkdown(`\n\n[Open manual](${item.url})`);
    }
    md.isTrusted = true;
    ci.documentation = md;
  }
  ci.sortText = '1_' + item.label.toLowerCase();
  ci.commitCharacters = ['('];
  return ci;
}

function activate(context) {
  const api = loadApi(context);

  // Completion
  const completionProvider = vscode.languages.registerCompletionItemProvider(
    { language: 'agsscript' },
    {
      provideCompletionItems(doc, position) {
        // Always offer the API completions
        const items = api.map(toCompletion);
        return new vscode.CompletionList(items, true);
      }
    },
    '.', '(' // trigger characters
  );

  // Hover
  const hoverProvider = vscode.languages.registerHoverProvider(
    { language: 'agsscript' },
    {
      provideHover(doc, position) {
        const range = doc.getWordRangeAtPosition(position, /[A-Za-z_][\w.]*/);
        const word = range ? doc.getText(range) : '';
        if (!word) return;
        // try exact, then match by last segment (after dot)
        let item = api.find(i => i.label.toLowerCase() === word.toLowerCase());
        if (!item && word.includes('.')) {
          const last = word.split('.').pop();
          item = api.find(i => i.label.toLowerCase().endsWith('.' + last.toLowerCase()) || i.label.toLowerCase() === last.toLowerCase());
        }
        if (!item) return;
        const md = new vscode.MarkdownString();
        if (item.receiver) {
          md.appendMarkdown(`**${item.receiver}.**`);
        }
        md.appendCodeblock(item.detail || item.label, 'agsscript');
        if (item.documentation) md.appendMarkdown('\n' + item.documentation);
        if (item.url) {
          md.appendMarkdown(`\n\n[Open manual](${item.url})`);
        }
        md.isTrusted = true;
        return new vscode.Hover(md, range);
      }
    }
  );

  context.subscriptions.push(completionProvider, hoverProvider);
}

function deactivate() {}

module.exports = { activate, deactivate };
