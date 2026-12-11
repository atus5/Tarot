import { normalizeQuestion } from "./question-guidance";

const smallNumbers: Record<string, number> = {
  khong: 0, mot: 1, hai: 2, doi: 2, cap: 2, ba: 3, bon: 4, tu: 4,
  nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10,
};

function readQuantity(quantity: string): number | "specify" | null {
  if (/^\d+$/.test(quantity)) return Number(quantity);
  if (Object.hasOwn(smallNumbers, quantity)) return smallNumbers[quantity];
  if (/^(?:vai|may|nhieu|it|mot vai|mot so|bao nhieu)$/.test(quantity)) return "specify";
  const tokens = quantity.split(" ");
  if (tokens.every((word) => Object.hasOwn(smallNumbers, word) || /^(?:tram|nghin|ngan|trieu|le|linh|lam|hoac|den|toi|hay|am|\d+)$/.test(word))) {
    if (tokens.some((word) => /^(?:hoac|den|toi|hay|am)$/.test(word))) return "specify";
    return /\b(?:muoi|tram|nghin|ngan|trieu)\b/.test(quantity) ? Infinity : "specify";
  }
  return null;
}

export function requestedClarifiers(message: string, awaitingQuantity = false): number | "specify" | null {
  const words = normalizeQuestion(message.replace(/(\d)\s*[-–/,.]\s*(?=\d)/g, "$1 hoặc ")
    .replace(/(^|\s)-(?=\d)/g, "$1âm ")).replace(/(\d)(?=la\b)/g, "$1 ");
  if (awaitingQuantity) {
    const reply = readQuantity(words.replace(/ (?:nhe|thoi|a)$/, ""));
    if (reply !== null) return reply;
  }
  for (const verb of words.matchAll(/\b(?:rut|boc|lay|chon|lat|xem them|xem tiep|xin them)\b/g)) {
    const before = words.slice(0, verb.index).trimEnd();
    if (/\b(?:(?:khong|ko|k|chua|chang)(?: (?:muon|dinh|can|nen|duoc))?|dung|da|vua|sau khi|y nghia khi|(?:tai sao|vi sao|gia su|neu)(?: (?:minh|toi|em|ban))?)$/.test(before)) continue;
    const tail = words.slice(verb.index + verb[0].length).trim();
    if (/^(?:them )?(?:ca|nguyen|het|toan bo) (?:bo|xap|chong|bai)\b/.test(tail)) return Infinity;
    const noun = /\b(?:la(?: bai)?|quan bai|the bai)\b/.exec(tail);
    if (!noun) {
      if (/^(?:them|tiep)(?: bai)?(?: nhe| nua| di| duoc khong)*$/.test(tail)) return 1;
      const quantityOnly = /^(?:them|tiep) (.+?)(?: nhe| thoi| di)?$/.exec(tail);
      if (quantityOnly) {
        const count = readQuantity(quantityOnly[1]);
        if (count !== null) return count;
      }
      continue;
    }
    const after = tail.slice(noun.index + noun[0].length).trim();
    if (/^(?:hay|hoac|den|toi|va) (?:them )?(?:\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)\b/.test(after)) return "specify";
    if (/^(?:thu|so|dau|cuoi|cu|ban dau|trong luot|vua|da|co y nghia)\b/.test(after)) continue;
    const quantity = tail.slice(0, noun.index).replace(/^(?:(?:them|tiep|thu|dai|giup|ho|cho|minh|toi|em|tui|tao)\s+)*/, "").trim();
    const count = quantity ? readQuantity(quantity) : 1;
    if (count !== null) return count;
  }
  if (/\b(?:rut|boc|lay|chon|lat)\b/.test(words)) return null;
  const bareRange = /^(?:them )?(\S+) la (?:hay|hoac|den|toi|va) (?:them )?(\S+) la(?: nua)?$/.exec(words);
  if (bareRange && readQuantity(bareRange[1]) !== null && readQuantity(bareRange[2]) !== null) return "specify";
  const bare = /^(?:(?:cho (?:minh|toi|em|tui)|them) )?(.+?) la(?: bai)?(?: nua| thoi| nhe| a| di)*$/.exec(words);
  if (bare) return readQuantity(bare[1]);
  const ellipsis = /^(?:them )?(.+) nua(?: nhe| thoi| a)?$/.exec(words);
  return ellipsis ? readQuantity(ellipsis[1]) : null;
}

export function checkClarifierCount(requested: number | "specify", spread: string, limit: number, remaining: number, closed: boolean) {
  if (closed) return "Bàn này đã đóng phần bốc thêm. Bạn vẫn có thể hỏi về các lá đã mở.";
  if (remaining === 0) return `Bạn đã bốc đủ ${limit} lá làm rõ của lượt này. Bạn muốn cùng xem kỹ lá nào đã mở?`;
  if (requested === "specify" || requested < 1) {
    return remaining === 1 ? "Bạn còn một lá làm rõ. Nhắn “1” nếu bạn muốn bốc lá này."
      : `Bạn muốn bốc mấy lá? Hãy chọn một số từ 1 đến ${remaining}.`;
  }
  if (requested > remaining) {
    return `Kiểu trải ${spread} cho bốc thêm tối đa ${limit} lá trong cả lượt. Bạn còn ${remaining} lá có thể bốc.`;
  }
  return requested;
}
