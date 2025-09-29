export type ApiKind = 'Function' | 'Method' | 'Property' | 'function' | 'method' | 'property';

export interface ApiItem {
  label: string;
  insertText?: string;
  detail?: string;
  documentation?: string;
  url?: string;
  link?: string;
  kind?: ApiKind;
  receiver?: string;
}
