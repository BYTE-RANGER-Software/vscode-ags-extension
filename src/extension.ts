
import * as vscode from 'vscode';
import { loadApiItems, toCompletion, makeHover } from './api';
import type { ApiItem } from './types';

const LANGUAGE_ID = 'agsscript';

export async function activate(context: vscode.ExtensionContext) {
  const api: ApiItem[] = await loadApiItems(context);

  const completion = vscode.languages.registerCompletionItemProvider(
    { language: LANGUAGE_ID },
    {
      provideCompletionItems(document, position) {
        const wordRange = document.getWordRangeAtPosition(position, /[A-Za-z_][\w.]*/);
        const token = wordRange ? document.getText(wordRange) : '';
        const prevChar = position.character > 0 ? document.lineAt(position.line).text[position.character - 1] : '';
        const preferMembers = prevChar === '.' || (token.includes('.') && token.split('.').length > 1);
        const items = api
          .filter(i => (preferMembers ? !!(i.receiver || (i.kind && i.kind.toString().toLowerCase() !== 'function')) : true))
          .map(toCompletion);
        return new vscode.CompletionList(items, true);
      }
    },
    '.', '('
  );

  const hover = vscode.languages.registerHoverProvider(
    { language: LANGUAGE_ID },
    {
      provideHover(document, position) {
        const range = document.getWordRangeAtPosition(position, /[A-Za-z_][\w.]*/);
        const word = range ? document.getText(range) : '';
        if (!word) return;
        let item = api.find(i => i.label.toLowerCase() === word.toLowerCase());
        if (!item && word.includes('.')) {
          const last = word.split('.').pop()!.toLowerCase();
          item = api.find(i => i.label.toLowerCase() === last || i.label.toLowerCase().endsWith('.' + last));
        }
        if (!item) return;
        return makeHover(item);
      }
    }
  );

  context.subscriptions.push(completion, hover);
}

export function deactivate() {}
