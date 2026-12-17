import type { LanguageCode } from '@/types';
import { en, type MessageKey } from './en';
import { id } from './id';

export type { MessageKey };

const dictionaries: Record<LanguageCode, Record<MessageKey, string>> = { en, id };

export type TFunction = (key: MessageKey | string, params?: Record<string, string | number>) => string;

export function createT(lang: LanguageCode): TFunction {
  const dict = dictionaries[lang] ?? en;
  return (key, params) => {
    let text: string = (dict as Record<string, string>)[key] ?? (en as Record<string, string>)[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) text = text.split(`{${k}}`).join(String(v));
    }
    return text;
  };
}
