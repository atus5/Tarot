import { readingSpreads } from "@/lib/readings";
import type { DrawnCard, Reading } from "@/lib/readings";
import type { GeneratedFollowUp } from "@/lib/follow-up";
import { movingOnReply, readFollowUpFrequency, readMovingOnSituation } from "./moving-on-follow-up";
import type { FollowUpFrequency, MovingOnContext } from "./moving-on-follow-up";
import { explanationForConcern, guidanceForQuestion, identifyQuestionConcern, normalizeQuestion, stepForConcern } from "./question-guidance";
import type { QuestionConcern } from "./question-guidance";

type CardNote = {
  id: string;
  name: string;
  position: string;
  direction: string;
  text: string;
};

export type Clarification = {
  anchorId: string;
  focus: "card" | "next-step" | "question";
  concern?: QuestionConcern;
};

type SharingFeeling = "sad" | "tired" | "worried" | "open";

type FollowUpContext =
  | { kind: "moving-on"; details: MovingOnContext }
  | { kind: "sharing"; feeling: SharingFeeling; frequency?: FollowUpFrequency };

export type FollowUpAnswer = {
  reply: string;
  explanation?: string[];
  cardNotes?: CardNote[];
  connection?: string;
  steps?: string[];
  reflection?: string;
  concern?: QuestionConcern;
  whenUnsure?: string;
  cardId?: string;
  clarification?: Clarification;
  context?: FollowUpContext;
};

const spreadOpenings = [
  "Điều bạn có thể nhìn lại là ",
  "Điều đáng để ý thêm là ",
  "Khi chọn bước tiếp theo, bạn có thể cân nhắc ",
];

function directionOf(card: DrawnCard) {
  return card.orientation === "REVERSED" ? "chiều ngược" : "chiều xuôi";
}

function noteForCard(card: DrawnCard, text: string): CardNote {
  return { id: card.id, name: card.nameVi, position: card.position, direction: directionOf(card), text };
}

export function withGeneratedAnswer(
  original: FollowUpAnswer,
  generated: GeneratedFollowUp,
  reading: Reading,
  clarifiers: DrawnCard[] = [],
): FollowUpAnswer {
  const explanation = generated.explanation?.length ? generated.explanation : original.explanation;
  return {
    ...original,
    reply: generated.opening,
    explanation: generated.cardNotes.length ? explanation : undefined,
    cardNotes: [
      ...generated.cardNotes.map((note, index) => noteForCard(reading.cards[index], note)),
      ...(generated.clarifierNotes ?? (generated.clarifierNote ? [generated.clarifierNote] : []))
        .slice(0, clarifiers.length).map((note, index) => noteForCard(clarifiers[index], note)),
    ],
    connection: generated.synthesis || undefined,
    steps: generated.steps,
    reflection: generated.nextQuestion || undefined,
  };
}

function notesFromSpread(reading: Reading, movingOn = false): CardNote[] {
  return reading.cards.map((card, index) => {
    const [meaning] = card.interpretation.split("\n\n");
    const followUp = card.followUp;
    const opening = reading.spread === "THREE" ? spreadOpenings[index] : "Lá bài gợi bạn để ý ";
    const note = followUp && (movingOn ? followUp.movingOn : opening + followUp.focus + ".");
    return noteForCard(card, note ?? meaning);
  });
}

function connectSpread(reading: Reading, closing: string) {
  if (reading.spread !== "THREE") return [reading.guidance, closing].filter(Boolean).join(" ");
  const [first, middle, last] = reading.cards;
  if (!first.followUp || !middle.followUp || !last.followUp) return closing;
  return `${first.nameVi} gợi bạn nhìn lại ${first.followUp.focus}. ${middle.nameVi} chuyển sự chú ý sang ${middle.followUp.focus}. Với ${last.nameVi}, bạn có thể cân nhắc ${last.followUp.focus}. ${closing}`;
}

const cardPositions = [
  /\bla (?:bai )?(?:dau(?: tien)?|(?:thu |so )?(?:1|mot)|thu nhat)\b/,
  /\bla (?:bai )?(?:giua|(?:thu |so )?(?:2|hai)|thu nhi)\b/,
  /\bla (?:bai )?(?:(?:thu |so )?(?:3|ba)|thu ba)\b/,
  /\bla (?:bai )?(?:(?:thu |so )?(?:4|bon)|thu tu)\b/,
];

function referencedCard(
  question: string,
  cards: Reading["cards"],
  selected: DrawnCard | null,
  previousCardId?: string,
  clarifiers: DrawnCard[] = [],
) {
  const available = [...cards, ...clarifiers];
  const words = " " + question + " ";
  const named = available.find((card) => [card.nameVi, card.id].some((value) => {
    const name = normalizeQuestion(value);
    return question === name || question.startsWith(name + " ")
      || words.includes(" la " + name + " ") || words.includes(" la bai " + name + " ");
  }));
  if (named) return named;
  if (clarifiers.length && /\bla (?:bai )?(?:lam ro|bo sung)\b/.test(question)) {
    const ordinal = question.replace(/\bla (?:bai )?(?:lam ro|bo sung)\b/, "la");
    const index = cardPositions.findIndex((pattern) => pattern.test(ordinal));
    return index === -1 ? clarifiers.at(-1) : clarifiers[index];
  }

  const index = cardPositions.findIndex((pattern) => pattern.test(question));
  if (index !== -1) return available[index];
  if (/\bla (?:bai )?cuoi(?: cung)?\b/.test(question)) return cards.at(-1);

  const positioned = cards.find(({ position }) => {
    const label = normalizeQuestion(position);
    return words.includes(" la " + label + " ") || words.includes(" vi tri " + label + " ");
  });
  if (positioned) return positioned;
  if (/\bla (?:bai )?(?:do|ay|vua noi)\b/.test(question)) {
    return available.find(({ id }) => id === previousCardId);
  }
  const refersToSelection = /\bla (?:bai )?(?:nay|dang xem|vua (?:lat|boc|rut)|moi (?:boc|rut))\b/.test(question)
    && !/\b(?:2|3|4|hai|ba|bon|cac|nhung) la\b/.test(question);
  return refersToSelection ? (clarifiers.at(-1) ?? selected) : null;
}

function openingLine(concern: QuestionConcern | undefined, topic: Reading["topic"]) {
  switch (concern) {
    case "trust":
      return "Bạn có thể mở lời về điều mình còn băn khoăn. “Mình thấy lòng tin giữa hai đứa đang lung lay. Khi cả hai có thời gian, mình muốn nghe bạn nhìn chuyện này thế nào.”";
    case "reconnect":
    case "after-breakup":
      return "Nếu muốn liên lạc lại, bạn có thể hỏi xem họ có sẵn sàng nói chuyện. “Nếu bạn thấy thoải mái, mình muốn cùng nhìn lại điều đã xảy ra và điều mỗi người cần lúc này.”";
    case "career-change":
    case "workload":
    case "workplace":
      return "Bạn có thể nói về một việc cụ thể. “Mình muốn làm rõ việc cần ưu tiên trước. Mình có thể trao đổi với bạn về thời hạn và phần việc mình phụ trách không?”";
    default:
      return topic === "WORK"
        ? "Bạn có thể đặt một câu hỏi cụ thể về công việc. “Mình muốn hiểu rõ kỳ vọng ở việc này. Bạn có thể cho mình một ví dụ về kết quả cần đạt không?”"
        : "Bạn có thể mở lời bằng điều mình đang cảm thấy. “Có một việc đang khiến mình bận lòng. Bạn có thời gian để nghe mình chia sẻ và nói mình biết bạn nghĩ gì không?”";
  }
}

function explainCard(card: DrawnCard, concern?: QuestionConcern): FollowUpAnswer {
  const [meaning, reflection] = card.interpretation.split("\n\n");
  const situation = explanationForConcern(concern);
  return {
    reply: card.nameVi + " ở " + directionOf(card) + ", tại vị trí “" + card.position + "”. " + meaning,
    explanation: [situation ?? `Vị trí “${card.position}” cho biết phần nào của câu hỏi bạn có thể nhìn qua lá này. ${reflection ?? "Bạn có thể thử liên hệ ý của lá với một việc cụ thể đã xảy ra gần đây."}`],
    reflection: (concern === "moving-on" ? card.followUp?.movingOn : undefined) ?? (situation ? reflection : undefined),
    concern,
    cardId: card.id,
    whenUnsure: "Với lời gợi mở của lá " + card.nameVi + " ở vị trí “" + card.position
      + "”, hãy nghĩ đến một tình huống gần đây có liên quan. Bạn có thể ghi một điều đã xảy ra và một điều mình còn muốn làm rõ.",
  };
}

const firstSteps: Partial<Record<QuestionConcern, string>> = {
  trust: "Về chuyện lòng tin, hãy chọn một tình huống bạn muốn làm rõ. Ghi lại điều bạn trực tiếp thấy hoặc nghe, rồi đặt một câu hỏi về tình huống đó khi bạn sẵn sàng.",
  reconnect: "Trước khi tìm cách kết nối lại, hãy viết một điều bạn mong cuộc trò chuyện làm rõ. Bạn có thể tự đọc lại câu đó trước khi quyết định có gửi lời nhắn hay chưa.",
  "career-change": "Với quyết định đổi việc, hãy chọn một tiêu chí khiến bạn còn phân vân. Hỏi một câu để kiểm tra tiêu chí đó, chẳng hạn công việc mới đòi hỏi bạn dành bao nhiêu thời gian mỗi tuần.",
  workload: "Viết ra một đầu việc đang chiếm nhiều sức. Chọn một phần bạn có thể xin dời hạn hoặc nhờ người khác hỗ trợ và nói rõ bạn cần giúp ở đâu.",
};

const unsureSteps: Record<Reading["topic"], string> = {
  GENERAL: "Hãy chọn việc gần nhất khiến bạn bận lòng và thử viết tiếp câu “Điều mình còn chưa rõ là…”. Một dòng là đủ để bắt đầu.",
  LOVE: "Bạn có thể ghi riêng một điều vừa xảy ra và cảm xúc của mình lúc đó. Từ ví dụ đó, thử gọi tên điều bạn muốn được hiểu hoặc muốn làm rõ.",
  WORK: "Hãy chọn một việc đang khiến bạn lưỡng lự. Ghi một điều bạn đã biết và một thông tin còn thiếu để làm bước tiếp theo.",
};

const missingContextExplanation = "Một chuyện có thể khó ở việc vừa xảy ra, ở cảm giác còn đọng lại, hoặc ở quyết định bạn đang đứng trước. Hãy chọn một chi tiết mình thấy dễ kể nhất. Biết bạn đang vướng ở đâu sẽ giúp mình nói rõ lời gợi ý áp dụng vào chuyện của bạn thế nào.";

const sharedFeelings = [
  {
    id: "sad",
    pattern: /\b(?:buon|co don|chanh long|ton thuong|hut hang|trong rong|dau long|muon khoc|khoc nhieu)\b/,
    reply: "Nghe như chuyện này đang làm bạn nặng lòng. Bạn có thể nói ra một phần, theo nhịp mà bạn thấy dễ chịu.",
    explanation: "Nỗi buồn có thể đến từ một điều vừa mất, một lời khiến bạn tổn thương hoặc cảm giác chưa được ai hiểu. Thử nghĩ lúc nào cảm giác ấy rõ nhất. Một khoảnh khắc cụ thể thường dễ kể và dễ nhìn lại hơn cả câu chuyện.",
    invitation: "Điều gì khiến bạn thấy nặng lòng nhất lúc này?",
    closing: "Đặt các lá cạnh nhau, thử gọi tên phần khiến bạn buồn rồi chọn một điều dịu dàng mình có thể làm cho chính mình ở hiện tại.",
    steps: [
      "Chọn lần gần đây nhất bạn thấy nặng lòng và viết một câu về điều bạn lúc đó cần nghe. Bạn có thể viết câu đó cho chính mình.",
      "Nếu hôm nay bạn muốn có người ở cạnh, có thể nhờ một người bạn tin nghe mình kể trong vài phút. Bạn có quyền chọn kể đến đâu.",
    ],
  },
  {
    id: "tired",
    pattern: /\b(?:kiet suc|qua tai|met moi|met qua|(?:toi|minh|em) (?:thay |rat )?met|cang thang|ap luc|khong con suc)\b/,
    reply: "Khi đã mệt, việc nghĩ tiếp cũng có thể thấy quá sức. Bạn có thể dành một lúc để thở và kể về phần đang lấy nhiều sức nhất.",
    explanation: "Có thể phần khiến bạn mệt là số việc đang dồn lại, hoặc một việc cứ kéo dài. Nhận ra mình đang thiếu thời gian, cần người hỗ trợ hay cần nghỉ một lúc sẽ giúp bạn chọn cách xử lý vừa sức hơn.",
    invitation: "Trong những việc đang dồn lại, việc nào khiến bạn mệt nhất?",
    closing: "Bạn có thể dùng lượt trải để nhìn lại phần đang lấy sức, nguồn hỗ trợ bạn đang có và việc nào nên xử lý trước.",
    steps: [
      "Thử ghi hai việc đang chiếm nhiều sức nhất. Với mỗi việc, đánh dấu xem mình cần làm ngay, có thể lùi lại, hay có thể nhờ người khác làm cùng.",
      "Chọn một việc có thể bớt đi hôm nay. Nếu muốn nhờ hỗ trợ, hãy nói rõ bạn cần giúp ở khâu nào và đến khi nào.",
    ],
  },
  {
    id: "worried",
    pattern: /\b(?:lo qua|lo lang|bat an|roi boi|hoang mang|so qua|so se|toi so|minh so|em so|that vong|buc minh|u uat|be tac|am uc)\b/,
    reply: "Có vẻ chuyện này vẫn còn làm bạn bận lòng. Bạn có thể dành một chút thời gian để gọi tên điều mình đang cảm thấy.",
    explanation: "Nỗi lo thường dễ lớn lên khi bạn thấy một dấu hiệu rồi phải tự đoán phần còn lại. Ví dụ, nếu ai đó chưa trả lời, điều đã xảy ra là bạn chưa nhận được hồi âm. Lý do có thể cần thêm thời gian hoặc một cuộc trao đổi để biết rõ.",
    invitation: "Có khoảnh khắc nào khiến cảm giác ấy rõ nhất không?",
    closing: "Khi đọc lượt trải, hãy thử tách điều đã thực sự xảy ra, cách bạn đang hiểu chuyện đó và điều bạn còn có thể kiểm tra.",
    steps: [
      "Viết hai dòng về chuyện đang khiến bạn lo. Một dòng là điều bạn biết chắc và một dòng là điều bạn còn đoán.",
      "Từ dòng thứ hai, chọn một điều bạn có thể hỏi hoặc xác nhận. Bạn có thể dành phần còn lại sang lúc mình bình tĩnh hơn.",
    ],
  },
] satisfies Array<{ id: SharingFeeling; pattern: RegExp; reply: string; explanation: string; invitation: string; closing: string; steps: string[] }>;

const askingToShare = {
  id: "open" as const,
  reply: "Bạn có thể kể từng chút, theo nhịp mà bạn thấy thoải mái.",
  explanation: "Nếu hiện giờ bạn muốn được lắng nghe, có thể bắt đầu bằng khoảnh khắc bạn mong có ai ở cạnh nhất. Bạn có thể kể chuyện xảy ra lúc đó hoặc điều bạn muốn người khác hiểu về cảm giác của mình.",
  invitation: "Điều gì đang khiến bạn bận lòng nhất?",
  closing: "Bạn có thể xem ý của lá nào gần với điều mình đang muốn nói nhất và dùng nó để bắt đầu kể.",
  steps: [
    "Chọn một khoảnh khắc cụ thể và viết điều đã xảy ra bằng một câu.",
    "Thêm một câu về cảm giác lúc ấy hoặc điều bạn mong có người hiểu. Bạn có thể dừng ở bất kỳ phần nào thấy đủ.",
  ],
};

const practicalReplies = [
  {
    pattern: /\b(?:tha thu|bo qua chuyen do|cho (?:ho|nguoi ay|nguoi kia|nhau) them (?:mot )?co hoi)\b/,
    reply: "Nếu đang cân nhắc tha thứ, bạn có thể nhìn xem người kia có thừa nhận việc đã xảy ra và giữ được thay đổi nào theo thời gian. Hãy chọn một giới hạn bạn muốn giữ trong lúc còn cân nhắc.",
    explanation: "Bạn có thể vẫn quý người ấy và vẫn cần thời gian để xem mình có cảm thấy an tâm hay không. Ví dụ, sau một lời xin lỗi, điều có thể quan sát là họ có giữ thỏa thuận mới trong những lần tới không.",
    whenUnsure: "Thử viết một điều bạn cần để thấy an tâm hơn. Chọn điều có thể nhìn thấy qua hành động hằng ngày, như một thỏa thuận được giữ.",
  },
  {
    pattern: /\b(?:khong (?:tra loi|phan hoi|hoi am|rep|nhan (?:tin )?lai)|seen (?:luon |khong |ma khong )?rep|bo seen|bi ghost|phat lo tin nhan|(?:ho|nguoi (?:do|ay|kia)|anh ay|co ay|ban ay|vo|chong|dong nghiep|sep)(?: (?:toi|minh|van|cu)){0,2} (?:im lang|lang tranh|ne tranh|tranh mat|khong muon (?:noi|tra loi)))\b/,
    reply: "Nếu đang chờ phản hồi, hãy cho người kia khoảng thời gian để trả lời. Khi cần làm rõ, bạn có thể gửi một lời hỏi ngắn về lúc họ sẵn sàng trao đổi, rồi chọn một việc của mình để làm trong thời gian chờ.",
    explanation: "Việc chưa có tin nhắn trả lời có thể khiến bạn băn khoăn vì chưa biết nên chờ hay hỏi thêm. Lúc này, điều bạn biết là chưa có hồi âm. Một lời hỏi rõ ràng có thể giúp bạn biết họ có sẵn sàng nói chuyện, còn lý do họ im lặng cần chính họ chia sẻ.",
    whenUnsure: "Bạn có thể viết tin nhắn ở dạng bản nháp trước. Thử một câu ngắn như “Khi nào tiện, mình muốn trao đổi rõ hơn về chuyện này.”",
  },
  {
    pattern: /\b(?:con (?:yeu|thuong|nho|quan tam|tinh cam)|het (?:yeu|thuong|tinh cam)|co (?:yeu|thuong|nho|thich) (?:toi|minh|em|tao|tui)|(?:nguoi (?:ay|kia|do)|anh ay|co ay|vo|chong|ho|doi phuong) (?:dang )?(?:nghi gi|cam thay gi|muon gi|co muon|se quay lai))\b/,
    reply: "Bạn có thể nhìn vào sự quan tâm thể hiện qua hành động và hỏi trực tiếp khi cả hai sẵn sàng. Một câu nhẹ nhàng là “Bạn đang mong điều gì ở mối quan hệ của tụi mình lúc này?”",
    explanation: "Một cử chỉ quan tâm có thể khiến bạn hy vọng, nhất là khi chuyện giữa hai người còn mơ hồ. Để ý cách họ chủ động và giữ lời qua vài lần gặp sẽ cho bạn thêm dữ kiện để nói về điều mỗi người đang mong muốn.",
    whenUnsure: "Trước cuộc trò chuyện, hãy ghi một hành động bạn đã thấy và một điều về cảm xúc mà chỉ người kia mới có thể nói rõ.",
  },
  {
    pattern: /\b(?:bao gio|khi nao|luc nao|bao lau|may ngay|may tuan|(?:doi|cho) (?:phan hoi|hoi am|tra loi))\b/,
    reply: "Bạn có thể chọn thời điểm theo một điều kiện cụ thể, như lúc đã có đủ thông tin để quyết định hoặc đã sắp được thời gian để trao đổi. Đặt một mốc để tự xem lại điều đó trong lúc chờ.",
    explanation: "Chờ một mốc chưa rõ dễ khiến bạn phải kiểm tra đi kiểm tra lại. Một mốc do bạn tự chọn, chẳng hạn cuối tuần, giúp bạn biết lúc nào nên xem lại chuyện này và kiểm tra đã có gì thay đổi.",
    whenUnsure: "Hãy chọn một mốc chỉ để nhìn lại tình hình. Đến lúc đó, xem đã có thêm thông tin hay dấu hiệu nào để đổi bước tiếp theo.",
  },
  {
    pattern: /\b(?:het hy vong|trong rong|rat buon|so (?:bi bo|mat ho|mat nguoi ay)|hoang mang|met qua|khong chiu noi|em so|toi so)\b/,
    reply: "Khi cảm xúc đang mạnh, hãy chọn một việc có thể làm ngay để bạn thấy ổn hơn một chút, như rời màn hình vài phút hoặc nhắn cho người bạn tin. Việc cần quyết có thể xem lại khi bạn thấy vững hơn.",
    explanation: "Cùng một lúc, bạn có thể vừa muốn bớt khó chịu, vừa muốn giải quyết ngay chuyện làm mình lo. Gọi tên điều mình cần trong vài phút tới sẽ giúp bạn chọn một việc vừa sức trước, chẳng hạn tìm ai đó lắng nghe.",
    whenUnsure: "Thử chọn một người bạn thấy an toàn để nói rằng hôm nay mình cần được lắng nghe.",
  },
];

function knownFirstStep(concern?: QuestionConcern) {
  return concern ? firstSteps[concern] ?? stepForConcern(concern) : undefined;
}

function isUnsureReply(question: string) {
  const shortReply = question
    .replace(/^(?:toi|minh|em|tui|tao|to|con|chau) /, "")
    .replace(/^(?:(?:cung|that su|thuc su|van) )+/, "");
  return /^(?:khong|ko|k|hong|chang|chua|dau) (?:biet|ro|hieu)(?: (?:(?:phai |nen )?lam (?:gi|sao)(?: (?:truoc|tiep|bay gio))?|(?:nen )?bat dau tu dau))?(?: (?:gi|lam|nua|luon|dau|ca|a)){0,3}$/.test(shortReply)
    || /^(?:chua nghi ra|chua co cau tra loi|roi qua)(?: nua)?$/.test(shortReply);
}

export function answerFollowUp(
  question: string,
  reading: Reading,
  initialConcern?: QuestionConcern,
  selected: DrawnCard | null = null,
  previous?: FollowUpAnswer,
  clarifiers: DrawnCard[] = [],
): FollowUpAnswer {
  const normalized = normalizeQuestion(question)
    .replace(/\b(?:ko|k|hok|hong)(?= (?:biet|ro|hieu|rep|tra loi|phan hoi|nhan tin)\b)/g, "khong");
  const lastConcern = previous?.concern ?? initialConcern;
  const lastContext = previous?.context;
  if (isUnsureReply(normalized)) {
    return {
      reply: "Bạn có thể chậm lại một nhịp. " + (previous?.whenUnsure ?? knownFirstStep(lastConcern) ?? unsureSteps[reading.topic]),
      explanation: ["Khi chưa biết nên nói gì, một chi tiết nhỏ cũng đủ để bắt đầu. Bạn có thể nghĩ đến lần gần nhất điều đó làm mình bận tâm, rồi kể điều khiến bạn chú ý lúc ấy. Bạn cũng có thể bắt đầu từ chính chỗ mình đang phân vân."],
      concern: lastConcern,
      whenUnsure: "Hãy dành vài phút nghỉ và chọn lúc bạn muốn quay lại với câu hỏi.",
      cardId: previous?.cardId,
      context: lastContext,
    };
  }

  const card = referencedCard(normalized, reading.cards, selected, previous?.cardId, clarifiers);
  const concern = identifyQuestionConcern(question);
  const context = concern && !["conversation", "decision", "uncertainty", "overwhelm"].includes(concern)
    ? concern
    : lastConcern;
  const explanation = [explanationForConcern(context ?? concern) ?? missingContextExplanation];
  const asksToElaborate = /\b(?:cu the hon|noi them|noi ro hon|noi ky hon|noi ki hon|y la sao|giai thich them|giai thich ky hon|tai sao|vi sao|vay la sao)\b/.test(normalized);
  const asksForNextStep = /\b(?:bat dau|buoc tiep theo|buoc (?:dau|nho)|viec dau tien|(?:nen|can|phai|co the) lam (?:gi|sao|the nao)|lam gi (?:truoc|bay gio|tiep)|gio (?:thi )?sao|(?:gio|bay gio|vay) (?:phai )?lam sao|hom nay|uu tien)\b/.test(normalized);
  const asksAboutCard = card && /\b(?:nghia|giai thich|muon (?:noi|nhac)|noi len|noi gi|co y gi|la gi|hieu (?:the nao|sao))\b/.test(normalized);
  const practical = practicalReplies.find(({ pattern }) => pattern.test(normalized));
  const directQuestion = /\b(?:co nen|nen (?:chon|hoi|noi|nhan|gap|doi)|(?:nen|co the|can|phai) lam (?:gi|sao)|lam (?:sao|cach nao) de|cach de|the nao|ra sao|gi truoc|bat dau tu dau|buoc (?:dau|nho|tiep theo) nao|dau hieu|can chu y dieu gi|(?:nen|muon) (?:biet|hieu|lam ro) dieu gi)\b/.test(normalized)
    || Boolean(practical && /\b(?:thi sao|con (?:yeu|thuong|quan tam) .+ khong)\b/.test(normalized));
  const asksToShare = /\b(?:chi muon (?:tam su|than tho|ke ra|noi ra|duoc lang nghe)|muon tam su|can nguoi (?:nghe|lang nghe))\b/.test(normalized);
  const previousClarification = asksToElaborate && !directQuestion ? previous?.clarification : undefined;
  const specificQuestion = !asksToShare && Boolean(asksAboutCard || directQuestion
    || (asksToElaborate && card) || previousClarification);
  const clarification: Clarification | undefined = specificQuestion ? {
    anchorId: card?.id ?? previousClarification?.anchorId ?? (reading.cards.at(-1) ?? reading.cards[0]).id,
    focus: card ? "card" : asksForNextStep ? "next-step" : (previousClarification?.focus ?? "question"),
    concern: context,
  } : undefined;
  const frequency = readFollowUpFrequency(normalized);
  const situation = readMovingOnSituation(normalized);
  const missesSomeone = /\bnho (?:(?:ve|den) )?(?:nguoi (?:ay|kia|do|cu|yeu cu|ta)|anh ay|co ay|ban ay|ho|nyc)\b/.test(normalized)
    || /\b(?:toi|minh|em|tui|tao) (?:(?:van |con |cu |rat )?nho (?:qua|lam)|(?:van |con )?thuong (?:ho|nguoi ay|anh ay|co ay))\b/.test(normalized);
  const stillMissingSomeone = /\b(?:van (?:con )?nho|cu nho|(?:nghi (?:ve|den)) (?:ho|nguoi ay|anh ay|co ay)|van dau long|khong the quen)\b/.test(normalized);
  const asksForHelpMovingOn = context === "moving-on" && !card && !practical && (asksToElaborate || asksForNextStep);
  const followsUpOnMovingOn = (!concern || ["after-breakup", "uncertainty", "overwhelm", "conversation"].includes(concern))
    && (missesSomeone || ((context === "moving-on" || context === "after-breakup")
      && (frequency || situation || stillMissingSomeone || asksForHelpMovingOn)));
  if (card && asksAboutCard) {
    return { ...explainCard(card, concern === "moving-on" || missesSomeone ? "moving-on" : context), clarification, context: lastContext };
  }

  if (concern === "moving-on" || followsUpOnMovingOn) {
    const prior = lastContext?.kind === "moving-on" ? lastContext.details : undefined;
    const details = { frequency: frequency ?? prior?.frequency, situation: situation ?? prior?.situation };
    const mode = asksToElaborate ? "elaborate" : asksForNextStep ? "next-step" : specificQuestion ? "question" : "sharing";
    const response = movingOnReply(details, { frequency, situation }, mode);
    return {
      ...response,
      explanation: response.explanation ?? [explanationForConcern("moving-on") ?? missingContextExplanation],
      connection: connectSpread(reading, response.connection),
      cardNotes: notesFromSpread(reading, true),
      concern: "moving-on",
      whenUnsure: "Bạn có thể bắt đầu bằng một việc thật nhỏ trong những lúc hay nhớ nhất. Hãy chọn một việc khiến ngày hôm nay dễ đi qua hơn một chút.",
      clarification: clarification && { ...clarification, concern: "moving-on" },
      context: { kind: "moving-on", details },
    };
  }

  const recurring = (!concern || concern === "uncertainty") && (frequency || asksToElaborate) && lastContext?.kind === "sharing"
    ? lastContext : undefined;
  const sharing = !specificQuestion && (sharedFeelings.find(({ pattern }) => pattern.test(normalized))
    ?? (recurring ? sharedFeelings.find(({ id }) => id === recurring.feeling) ?? askingToShare : undefined)
    ?? (asksToShare ? askingToShare : undefined));
  if (sharing) {
    const repeated = frequency === "all-day" ? "Cảm giác này kéo dài gần như cả ngày có thể làm bạn rất mệt. "
      : frequency === "daily" ? "Nếu ngày nào cảm giác này cũng trở lại, bạn có thể bắt đầu từ một khoảnh khắc cụ thể. "
        : frequency === "sometimes" ? "Hãy chọn lần gần đây nhất cảm giác này xuất hiện. " : "";
    return {
      reply: repeated + sharing.reply,
      explanation: [sharing.explanation],
      cardNotes: notesFromSpread(reading),
      connection: connectSpread(reading, sharing.closing),
      steps: sharing.steps,
      reflection: recurring ? "Trong lần gần đây nhất, điều gì đã xảy ra ngay trước khi bạn thấy như vậy?" : sharing.invitation,
      concern: context === "moving-on" ? undefined : context,
      whenUnsure: "Bạn có thể bắt đầu bằng một câu về lúc mình thấy như vậy. Chỉ kể phần bạn muốn chia sẻ.",
      context: { kind: "sharing", feeling: sharing.id, frequency: frequency ?? recurring?.frequency },
    };
  }

  if (frequency && !concern) {
    return {
      reply: "Bạn đang nói về một điều thường quay lại. Hãy thử kể một lần gần đây, bắt đầu bằng việc xảy ra ngay trước đó.",
      explanation: ["Việc lặp lại cho biết chuyện này vẫn đang chiếm sự chú ý của bạn. Nếu kể thêm nó thường xảy ra vào lúc nào hoặc ngay sau việc gì, mình có thể cùng bạn nhìn kỹ phần làm bạn mệt nhất."],
      reflection: "Điều lặp lại là một chuyện bạn gặp, một nỗi lo hay một cảm giác? Biết thêm điều đó sẽ giúp nối câu chuyện với lượt trải của bạn.",
      concern: context,
    };
  }

  const actionCard = reading.cards[readingSpreads[reading.spread].actionIndex] ?? reading.cards[0];
  const action = reading.guidanceParts?.action;
  const [actionMeaning, actionReflection] = actionCard.interpretation.split("\n\n");
  const actionPrompt = reading.guidance ?? actionReflection ?? actionMeaning;

  const cardPrompt = (context === "moving-on" ? card?.followUp?.movingOn : undefined)
    ?? card?.interpretation.split("\n\n")[1];

  const cardNotes = card ? undefined : notesFromSpread(reading);
  if (practical) {
    return {
      reply: practical.reply,
      explanation: [practical.explanation],
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      clarification,
      whenUnsure: practical.whenUnsure,
      cardId: card?.id,
    };
  }

  if (/\b(?:chua san sang|chua muon noi|chua the noi chuyen|(?:toi|minh|em|tui) khong muon noi)\b/.test(normalized)) {
    return {
      reply: "Bạn có thể cho mình thêm thời gian. Hãy viết điều đang vướng, giữ lại cho riêng mình và chọn lúc đọc lại khi bình tĩnh hơn. Nếu việc đó cần trao đổi, hãy tìm một lúc cả hai có thể lắng nghe.",
      explanation: ["Chuẩn bị điều muốn nói và chọn lúc để nói là hai việc riêng. Một bản nháp có thể giúp bạn nhận ra mình đang ngại vì chưa biết diễn đạt thế nào, hay vì thời điểm hiện tại chưa thuận tiện."],
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      clarification,
      whenUnsure: "Bắt đầu bằng việc gọi tên điều khiến bạn còn ngại. Bạn có thể chọn một lý do và giữ nó trong bản nháp cho riêng mình.",
    };
  }

  if (concern === "conversation" || /\b(?:mo loi|noi gi|noi sao|nen noi chuyen|nhan (?:tin )?(?:gi|sao|the nao)|tra loi (?:gi|sao|the nao|ra sao)|rep (?:gi|sao|the nao)|mo dau cuoc tro chuyen)\b/.test(normalized)) {
    return {
      reply: openingLine(context, reading.topic),
      explanation,
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      clarification,
      whenUnsure: "Bạn có thể tập mở lời trên một bản nháp. Thử viết một câu bắt đầu bằng “Điều mình muốn bạn hiểu là…” rồi đọc lại xem câu đó đã nói đúng ý mình chưa.",
    };
  }

  if (/\b(?:dau hieu|lam sao (?:de )?(?:biet|nhan ra)|can chu y dieu gi|quan sat|chung cu)\b/.test(normalized)) {
    return {
      reply: context === "trust"
        ? "Về lòng tin, hãy để ý lời nói có đi cùng hành động theo thời gian và hai bên có thể trao đổi rõ ràng về điều còn mơ hồ. Bạn có thể ghi lại một việc mình trực tiếp quan sát được."
        : "Hãy chọn một dấu hiệu bạn có thể trực tiếp quan sát, chẳng hạn một việc được thực hiện đúng hẹn hoặc một phản hồi rõ ràng. Dùng điều đó để xem có nên điều chỉnh bước tiếp theo.",
      explanation,
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      clarification,
      whenUnsure: "Thử chọn một việc bạn có thể kiểm tra trực tiếp, như một lời hẹn được giữ. Nếu chưa nghĩ ra ví dụ, bạn có thể để ý một việc cụ thể trong lần trao đổi tới.",
    };
  }

  if (asksForNextStep) {
    const step = knownFirstStep(context);
    return {
      reply: step ?? (action
        ? "Một bước nhỏ từ lá " + actionCard.nameVi + " là " + action + ". Chọn phần bạn có thể thực hiện hôm nay."
        : actionPrompt),
      explanation,
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      clarification,
      whenUnsure: "Thu nhỏ việc đó đến phần có thể làm trong vài phút. Viết một câu đầu tiên hoặc chọn một thông tin cần biết thêm là đủ để bắt đầu.",
    };
  }

  if (card) {
    return { ...explainCard(card, context), clarification };
  }

  if (/\b(?:(?:ba|3|bon|4) la|ca (?:luot )?trai(?: bai)?)\b/.test(normalized)) {
    return { reply: guidanceForQuestion(reading, context) ?? unsureSteps[reading.topic], explanation, cardNotes, concern: context, clarification };
  }

  if (concern && concern !== "uncertainty") {
    return { reply: knownFirstStep(concern) ?? unsureSteps[reading.topic],
      explanation: [explanationForConcern(concern) ?? missingContextExplanation], cardNotes, concern: context, clarification };
  }

  return {
    reply: (asksToElaborate ? previous?.whenUnsure : undefined)
      ?? knownFirstStep(context)
      ?? reading.guidance
      ?? unsureSteps[reading.topic],
    explanation,
    cardNotes: asksToElaborate || clarification ? cardNotes : undefined,
    concern: context,
    clarification,
    whenUnsure: previous?.whenUnsure,
    cardId: previous?.cardId,
  };
}
