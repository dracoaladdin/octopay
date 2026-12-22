import { CurrencyType, PaymentMethod, ShareEntry } from '../types';

export interface ParsedAuthFields {
  displayName?: string;
  username?: string;
  email?: string;
}

export interface ParsedPaymentFields {
  title?: string;
  method?: PaymentMethod;
  currency?: CurrencyType;
  amount?: number;
  recipientHandle?: string;
  shares?: ShareEntry[];
}

function normalizeSpokenEmail(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\s+at\s+/g, '@')
    .replace(/\s+dot\s+/g, '.')
    .replace(/\s+underscore\s+/g, '_')
    .replace(/\s+dash\s+/g, '-')
    .replace(/\s+/g, '');
}

/**
 * Parses natural speech into Account Setup fields in real-time:
 * e.g. "My name is Alex, username dracoaladdin, email alex at gmail dot com"
 */
export function parseAuthSpeech(transcript: string): ParsedAuthFields {
  const result: ParsedAuthFields = {};
  const text = transcript.trim();
  if (!text) return result;

  // Email: "email <...> " or any spoken email pattern
  const emailMatch =
    text.match(/(?:email(?:\s+is|\s+address\s+is)?\s+)([a-z0-9._\-\s]+?(?:\s+at\s+|@)[a-z0-9._\-\s]+?(?:\s+dot\s+|\.)[a-z]{2,6})/i) ||
    text.match(/([a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,6})/i);
  if (emailMatch) {
    const cleaned = normalizeSpokenEmail(emailMatch[1]);
    if (cleaned.includes('@') && cleaned.includes('.')) {
      result.email = cleaned;
    }
  }

  // Username: "username is dracoaladdin" / "handle draco"
  const userMatch = text.match(
    /(?:username(?:\s+is)?|handle(?:\s+is)?)\s+([a-z0-9_.-]{2,24})/i
  );
  if (userMatch) {
    result.username = userMatch[1].toLowerCase().replace(/[^a-z0-9_.-]/g, '');
  }

  // Display name: "my name is Alex" / "call me Alex" / "name is Alex Rivera"
  const nameMatch = text.match(
    /(?:my\s+name\s+is|call\s+me|display\s+name(?:\s+is)?|i'm|i\s+am)\s+([a-z]+(?:\s+[a-z]+)?)/i
  );
  if (nameMatch) {
    const candidate = nameMatch[1].trim();
    if (!/^(username|email|password|from)$/i.test(candidate)) {
      result.displayName = candidate
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }

  return result;
}

/**
 * Parses natural speech into Payment & Share Split fields in real-time:
 * e.g. "Paid $240 on Cash App to $kaiBuilds for Map Commission, 60 percent Kai and 40 percent Maya"
 * e.g. "Paid 4500 robux gamepass to NovaUI for UI Pack, split evenly between Nova and Sam"
 */
export function parsePaymentSpeech(transcript: string): ParsedPaymentFields {
  const result: ParsedPaymentFields = {};
  const text = transcript.trim();
  if (!text) return result;
  const lower = text.toLowerCase();

  // 1. Method & Currency detection
  if (/(robux|roblox|game\s*pass|gamepass|r\$)/i.test(lower)) {
    result.method = 'roblox';
    result.currency = 'robux';
  } else if (/(cash\s*app|cashtag|\$[a-z])/i.test(lower)) {
    result.method = 'cashapp';
    result.currency = 'usd';
  }

  // 2. Amount detection
  const robuxAmt = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:robux|r\$)/i);
  const usdAmt =
    text.match(/\$\s*(\d[\d,]*(?:\.\d{1,2})?)/) ||
    text.match(/(\d[\d,]*(?:\.\d{1,2})?)\s*(?:dollars?|bucks?|usd)/i) ||
    text.match(/(?:paid|pay|sent|send|spent|spend)\s+(\d[\d,]*(?:\.\d{1,2})?)/i);

  if (robuxAmt) {
    const n = parseFloat(robuxAmt[1].replace(/,/g, ''));
    if (n > 0) {
      result.amount = Math.round(n);
      result.currency = 'robux';
      result.method = 'roblox';
    }
  } else if (usdAmt) {
    const n = parseFloat(usdAmt[1].replace(/,/g, ''));
    if (n > 0) {
      result.amount = n;
      if (!result.currency) result.currency = 'usd';
    }
  }

  // 3. Recipient handle ($cashtag or "to <handle>")
  const cashtagMatch = text.match(/(\$[a-z][a-z0-9_]{1,24})/i);
  if (cashtagMatch) {
    result.recipientHandle = cashtagMatch[1];
    if (!result.method) {
      result.method = 'cashapp';
      result.currency = 'usd';
    }
  } else {
    const toMatch = text.match(/\bto\s+@?([a-z][a-z0-9_.-]{1,24})/i);
    if (toMatch && !/^(cash|roblox|gamepass|pay|send)$/i.test(toMatch[1])) {
      result.recipientHandle =
        result.method === 'cashapp' ? `$${toMatch[1]}` : toMatch[1];
    }
  }

  // 4. Title ("for <title>")
  const forMatch = text.match(
    /\bfor\s+([a-z0-9\s&+'"-]{2,48}?)(?=(?:,|\bsplit\b|\bwith\b|\b\d+\s*(?:%|percent)|\bon\s+cash|\bvia\b|$))/i
  );
  if (forMatch) {
    const rawTitle = forMatch[1].trim();
    if (rawTitle.length >= 2) {
      result.title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);
    }
  }

  // 5. Share % splits
  // Pattern A: "60% Kai and 40% Maya" or "60 percent to Kai"
  const shareMatches: ShareEntry[] = [];
  const pctFirstRegex = /(\d{1,3})\s*(?:%|percent)\s*(?:to|for)?\s*([a-z][a-z0-9_]{1,20})/gi;
  const nameFirstRegex = /([a-z][a-z0-9_]{1,20})\s+(?:gets\s+|at\s+|is\s+)?(\d{1,3})\s*(?:%|percent)/gi;
  const seen = new Set<string>();

  let m: RegExpExecArray | null;
  while ((m = pctFirstRegex.exec(text)) !== null) {
    const pct = Math.min(100, Math.max(1, parseInt(m[1], 10)));
    const rawName = m[2].trim();
    if (/^(and|to|for|of|in|on|with|split|cash|robux)$/i.test(rawName)) continue;
    const name = rawName.charAt(0).toUpperCase() + rawName.slice(1);
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      shareMatches.push({ id: `vs-${key}`, name, percentage: pct });
    }
  }

  if (shareMatches.length === 0) {
    while ((m = nameFirstRegex.exec(text)) !== null) {
      const rawName = m[1].trim();
      const pct = Math.min(100, Math.max(1, parseInt(m[2], 10)));
      if (/^(and|to|for|of|in|on|with|split|cash|robux|at|is|gets)$/i.test(rawName)) continue;
      const name = rawName.charAt(0).toUpperCase() + rawName.slice(1);
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        shareMatches.push({ id: `vs-${key}`, name, percentage: pct });
      }
    }
  }

  // Pattern B: "split evenly between Kai and Maya"
  if (shareMatches.length === 0) {
    const evenMatch = text.match(/split\s+(?:evenly\s+)?(?:between|with)\s+([a-z\s,]+)$/i);
    if (evenMatch) {
      const names = evenMatch[1]
        .split(/\s+and\s+|,\s*/i)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2 && /^[a-z]+$/i.test(s));
      if (names.length > 0) {
        const base = Math.floor(100 / names.length);
        names.forEach((n, idx) => {
          const cap = n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
          shareMatches.push({
            id: `vs-even-${idx}`,
            name: cap,
            percentage: idx === names.length - 1 ? 100 - base * (names.length - 1) : base,
          });
        });
      }
    }
  }

  if (shareMatches.length > 0) {
    result.shares = shareMatches;
  }

  return result;
}
