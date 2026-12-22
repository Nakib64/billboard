const BANNED_PATTERNS = [
  /\b(bet|betting|casino|1xbet|melbet|gambl|double money|crypto scam|porn|xxx|nsfw)\b/i,
  /(জুয়া|বেটিং|ক্যাসিনো|টাকা ডাবল|ভোট দিন|নৌকা|ধানের শীষ|অশ্লীল)/i,
  // Bangladesh phone numbers: 01XXXXXXXXX or +8801XXXXXXXXX
  /(\+?88)?01[3-9]\d{8}\b/,
];

export interface ModerationResult {
  flagged: boolean;
  reasons: string[];
}

export function checkContentModeration(input: {
  displayName: string;
  message: string;
  giftBy?: string | null;
  photoFilename?: string | null;
}): ModerationResult {
  const reasons: string[] = [];
  const combined = `${input.displayName} ${input.message} ${input.giftBy ?? ''}`;

  for (const pattern of BANNED_PATTERNS) {
    if (pattern.test(combined)) {
      reasons.push(`Matched rule filter: ${pattern.source}`);
    }
  }

  // Flag suspiciously named uploads for human eyes
  if (input.photoFilename && /(nsfw|nude|bet|casino|vote|politic)/i.test(input.photoFilename)) {
    reasons.push('Suspicious photo filename');
  }

  return {
    flagged: reasons.length > 0,
    reasons,
  };
}
