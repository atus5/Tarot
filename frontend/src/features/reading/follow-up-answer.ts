import type { DrawnCard, Reading } from "@/lib/readings";
import { guidanceForQuestion, identifyQuestionConcern, normalizeQuestion, stepForConcern } from "./question-guidance";
import type { QuestionConcern } from "./question-guidance";

type CardNote = {
  id: string;
  name: string;
  position: string;
  direction: string;
  text: string;
};

type FollowUpAnswer = {
  reply: string;
  cardNotes?: CardNote[];
  reflection?: string;
  concern?: QuestionConcern;
  whenUnsure?: string;
  cardId?: string;
};

const spreadOpenings = [
  "Điều bạn có thể nhìn lại là ",
  "Điều đáng để ý thêm là ",
  "Khi chọn bước tiếp theo, bạn có thể cân nhắc ",
];

function directionOf(card: DrawnCard) {
  return card.orientation === "REVERSED" ? "chiều ngược" : "chiều xuôi";
}

function notesFromSpread(reading: Reading, movingOn = false): CardNote[] {
  return reading.cards.map((card, index) => {
    const [meaning] = card.interpretation.split("\n\n");
    const followUp = card.followUp;
    const note = followUp && (movingOn ? followUp.movingOn : spreadOpenings[index] + followUp.focus + ".");
    return {
      id: card.id,
      name: card.nameVi,
      position: card.position,
      direction: directionOf(card),
      text: note ?? meaning,
    };
  });
}

const movingOnSteps = [
  {
    pattern: /\b(?:xem lai (?:anh|tin nhan|trang ca nhan)|doc lai tin nhan|vao trang ca nhan|kiem tra trang ca nhan|theo doi ho)\b/,
    step: "Khi muốn đọc lại tin nhắn hay xem lại ảnh, thử hẹn mình chờ mười phút. Trong lúc đó, đặt điện thoại xuống và làm một việc nhỏ hoặc gọi cho người mình tin. Hết khoảng chờ, bạn có thể chọn lại.",
  },
  {
    pattern: /\b(?:phai gap|van gap|gap nhau (?:hang ngay|moi ngay)|lam chung|hoc cung)\b/,
    step: "Nếu vẫn gặp nhau thường xuyên, bạn có thể giới hạn cuộc trao đổi vào việc cần làm. Sau lần gặp, dành cho mình vài phút ở một chỗ yên hoặc hẹn nói chuyện với người khiến bạn thoải mái.",
  },
  {
    pattern: /\b(?:ban dem|buoi toi|truoc khi ngu|kho ngu|mat ngu|khong ngu duoc)\b/,
    step: "Nếu nỗi nhớ thường nặng về tối, bạn có thể ghi một dòng rồi để chuyện đó đến sáng. Chọn một nếp nhẹ cho phần còn lại của buổi tối, như tắm hoặc đọc vài trang sách.",
  },
];

const movingOnFirstStep = "Hôm nay, hãy chọn một lúc bạn hay nhớ người ấy và chuẩn bị một việc nhỏ cho lúc đó. Chẳng hạn, nếu thường mở lại tin nhắn khi ở một mình, bạn có thể nhắn hẹn một người bạn hoặc ra ngoài đi bộ vài phút.";

function movingOnAnswer(reading: Reading, step?: string, card?: DrawnCard | null): FollowUpAnswer {
  return {
    reply: "Khi một người từng quan trọng, nỗi nhớ có thể trở lại cả vào những lúc bạn tưởng mình đã ổn hơn. Bạn có thể cho mình thời gian. Hôm nay, việc cần làm có thể chỉ là giúp mình dễ chịu hơn một chút.",
    cardNotes: notesFromSpread(reading, true),
    reflection: step ?? "Chọn một việc nhỏ trong những gợi ý trên để thử trước. Nếu nhìn lại ảnh hay tin nhắn làm bạn mệt, bạn có thể để việc đó sang một lúc khác và dùng khoảng ấy để ăn một bữa, đi bộ hoặc trò chuyện với người mình tin.",
    concern: "moving-on",
    whenUnsure: "Bạn có thể bắt đầu bằng một việc thật nhỏ trong những lúc hay nhớ nhất. Chẳng hạn, dành vài phút cho một việc chăm mình rồi xem bạn thấy thế nào.",
    cardId: card?.id,
  };
}

const cardPositions = [
  /\bla (?:bai )?(?:dau(?: tien)?|(?:thu |so )?(?:1|mot)|thu nhat)\b/,
  /\bla (?:bai )?(?:giua|(?:thu |so )?(?:2|hai)|thu nhi)\b/,
  /\bla (?:bai )?(?:cuoi(?: cung)?|(?:thu |so )?(?:3|ba)|thu ba)\b/,
];

function referencedCard(question: string, cards: Reading["cards"], selected: DrawnCard | null, previousCardId?: string) {
  const words = " " + question + " ";
  const named = cards.find((card) => [card.nameVi, card.id].some((value) => {
    const name = normalizeQuestion(value);
    return question === name || question.startsWith(name + " ")
      || words.includes(" la " + name + " ") || words.includes(" la bai " + name + " ");
  }));
  if (named) return named;

  const index = cardPositions.findIndex((pattern) => pattern.test(question));
  if (index !== -1) return cards[index];

  const positioned = cards.find(({ position }) => {
    const label = normalizeQuestion(position);
    return words.includes(" la " + label + " ") || words.includes(" vi tri " + label + " ");
  });
  if (positioned) return positioned;
  if (/\bla (?:bai )?(?:do|ay|vua noi)\b/.test(question)) {
    return cards.find(({ id }) => id === previousCardId);
  }
  const refersToSelection = /\bla (?:bai )?(?:nay|dang xem|vua lat)\b/.test(question)
    && !/\b(?:2|3|hai|ba|cac) la\b/.test(question);
  return refersToSelection ? selected : null;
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
  return {
    reply: card.nameVi + " ở " + directionOf(card) + ", tại vị trí “" + card.position + "”. " + meaning,
    reflection: (concern === "moving-on" ? card.followUp?.movingOn : undefined) ?? reflection,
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

const practicalReplies = [
  {
    pattern: /\b(?:tha thu|bo qua chuyen do|cho (?:ho|nguoi ay|nguoi kia|nhau) them (?:mot )?co hoi)\b/,
    reply: "Nếu đang cân nhắc tha thứ, bạn có thể nhìn xem người kia có thừa nhận việc đã xảy ra và giữ được thay đổi nào theo thời gian. Hãy chọn một giới hạn bạn muốn giữ trong lúc còn cân nhắc.",
    whenUnsure: "Thử viết một điều bạn cần để thấy an tâm hơn. Chọn điều có thể nhìn thấy qua hành động hằng ngày, như một thỏa thuận được giữ.",
  },
  {
    pattern: /\b(?:khong (?:tra loi|phan hoi|hoi am|rep|nhan (?:tin )?lai)|seen (?:luon |khong |ma khong )?rep|bo seen|bi ghost|phat lo tin nhan|(?:ho|nguoi (?:do|ay|kia)|anh ay|co ay|ban ay|vo|chong|dong nghiep|sep)(?: (?:toi|minh|van|cu)){0,2} (?:im lang|lang tranh|ne tranh|tranh mat|khong muon (?:noi|tra loi)))\b/,
    reply: "Nếu đang chờ phản hồi, hãy cho người kia khoảng thời gian để trả lời. Khi cần làm rõ, bạn có thể gửi một lời hỏi ngắn về lúc họ sẵn sàng trao đổi, rồi chọn một việc của mình để làm trong thời gian chờ.",
    whenUnsure: "Bạn có thể viết tin nhắn ở dạng bản nháp trước. Thử một câu ngắn như “Khi nào tiện, mình muốn trao đổi rõ hơn về chuyện này.”",
  },
  {
    pattern: /\b(?:con (?:yeu|thuong|nho|quan tam|tinh cam)|het (?:yeu|thuong|tinh cam)|co (?:yeu|thuong|nho|thich) (?:toi|minh|em|tao|tui)|(?:nguoi (?:ay|kia|do)|anh ay|co ay|vo|chong|ho|doi phuong) (?:dang )?(?:nghi gi|cam thay gi|muon gi|co muon|se quay lai))\b/,
    reply: "Bạn có thể nhìn vào sự quan tâm thể hiện qua hành động và hỏi trực tiếp khi cả hai sẵn sàng. Một câu nhẹ nhàng là “Bạn đang mong điều gì ở mối quan hệ của tụi mình lúc này?”",
    whenUnsure: "Trước cuộc trò chuyện, hãy ghi một hành động bạn đã thấy và một điều về cảm xúc mà chỉ người kia mới có thể nói rõ.",
  },
  {
    pattern: /\b(?:bao gio|khi nao|luc nao|bao lau|may ngay|may tuan|(?:doi|cho) (?:phan hoi|hoi am|tra loi))\b/,
    reply: "Bạn có thể chọn thời điểm theo một điều kiện cụ thể, như lúc đã có đủ thông tin để quyết định hoặc đã sắp được thời gian để trao đổi. Đặt một mốc để tự xem lại điều đó trong lúc chờ.",
    whenUnsure: "Hãy chọn một mốc chỉ để nhìn lại tình hình. Đến lúc đó, xem đã có thêm thông tin hay dấu hiệu nào để đổi bước tiếp theo.",
  },
  {
    pattern: /\b(?:het hy vong|trong rong|rat buon|so (?:bi bo|mat ho|mat nguoi ay)|hoang mang|met qua|khong chiu noi|em so|toi so)\b/,
    reply: "Khi cảm xúc đang mạnh, hãy chọn một việc có thể làm ngay để bạn thấy ổn hơn một chút, như rời màn hình vài phút hoặc nhắn cho người bạn tin. Việc cần quyết có thể xem lại khi bạn thấy vững hơn.",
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
): FollowUpAnswer {
  const normalized = normalizeQuestion(question)
    .replace(/\b(?:ko|k|hok|hong)(?= (?:biet|ro|hieu|rep|tra loi|phan hoi|nhan tin)\b)/g, "khong");
  const lastConcern = previous?.concern ?? initialConcern;
  if (isUnsureReply(normalized)) {
    return {
      reply: "Bạn có thể chậm lại một nhịp. " + (previous?.whenUnsure ?? knownFirstStep(lastConcern) ?? unsureSteps[reading.topic]),
      concern: lastConcern,
      whenUnsure: "Hãy dành vài phút nghỉ và chọn lúc bạn muốn quay lại với câu hỏi.",
      cardId: previous?.cardId,
    };
  }

  const card = referencedCard(normalized, reading.cards, selected, previous?.cardId);
  const concern = identifyQuestionConcern(question);
  const context = concern && !["conversation", "decision", "uncertainty", "overwhelm"].includes(concern)
    ? concern
    : lastConcern;
  const practical = practicalReplies.find(({ pattern }) => pattern.test(normalized));
  const asksToElaborate = /\b(?:cu the hon|noi them|noi ro hon|y la sao|giai thich them|tai sao|vi sao|vay la sao)\b/.test(normalized);
  const asksForNextStep = /\b(?:bat dau|buoc tiep theo|buoc (?:dau|nho)|viec dau tien|(?:nen|co the) lam (?:gi|sao|the nao)|lam gi (?:truoc|bay gio|tiep)|gio (?:thi )?sao|(?:gio|bay gio|vay) (?:phai )?lam sao|hom nay|uu tien)\b/.test(normalized);
  const movingOnStep = movingOnSteps.find(({ pattern }) => pattern.test(normalized))?.step;
  const stillMissingSomeone = /\b(?:van nho|cu nho|nho qua|nghi ve ho|van dau long|khong the quen)\b/.test(normalized);
  const asksForHelpMovingOn = context === "moving-on" && !card && !practical && (asksToElaborate || asksForNextStep);
  const followsUpOnMovingOn = (context === "moving-on" || context === "after-breakup")
    && (!concern || ["after-breakup", "uncertainty", "overwhelm"].includes(concern))
    && (movingOnStep || stillMissingSomeone || asksForHelpMovingOn);
  if (concern === "moving-on" || followsUpOnMovingOn) {
    return movingOnAnswer(reading, movingOnStep ?? (asksForHelpMovingOn ? movingOnFirstStep : undefined), card);
  }

  const middle = reading.cards[1];
  const action = reading.guidanceParts?.action;
  const [middleMeaning, middleReflection] = middle.interpretation.split("\n\n");
  const middlePrompt = action
    ? "Từ lá " + middle.nameVi + ", bạn có thể thử " + action + " nếu thấy phù hợp với tình huống."
    : middleReflection ?? middleMeaning;

  const cardPrompt = (context === "moving-on" ? card?.followUp?.movingOn : undefined)
    ?? card?.interpretation.split("\n\n")[1];

  if (card && /\b(?:nghia|giai thich|muon (?:noi|nhac)|noi len|noi gi|la gi|hieu (?:the nao|sao))\b/.test(normalized)) {
    return explainCard(card, context);
  }

  const cardNotes = card ? undefined : notesFromSpread(reading);
  if (practical) {
    return {
      reply: practical.reply,
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      whenUnsure: practical.whenUnsure,
      cardId: card?.id,
    };
  }

  if (/\b(?:chua san sang|chua muon noi|chua the noi chuyen|(?:toi|minh|em|tui) khong muon noi)\b/.test(normalized)) {
    return {
      reply: "Bạn có thể cho mình thêm thời gian. Hãy viết điều đang vướng, giữ lại cho riêng mình và chọn lúc đọc lại khi bình tĩnh hơn. Nếu việc đó cần trao đổi, hãy tìm một lúc cả hai có thể lắng nghe.",
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      whenUnsure: "Bắt đầu bằng việc gọi tên điều khiến bạn còn ngại. Bạn có thể chọn một lý do và giữ nó trong bản nháp cho riêng mình.",
    };
  }

  if (concern === "conversation" || /\b(?:mo loi|noi gi|noi sao|nen noi chuyen|nhan (?:tin )?(?:gi|sao|the nao)|tra loi (?:gi|sao|the nao|ra sao)|rep (?:gi|sao|the nao)|mo dau cuoc tro chuyen)\b/.test(normalized)) {
    return {
      reply: openingLine(context, reading.topic),
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      whenUnsure: "Bạn có thể tập mở lời trên một bản nháp. Thử viết một câu bắt đầu bằng “Điều mình muốn bạn hiểu là…” rồi đọc lại xem câu đó đã nói đúng ý mình chưa.",
    };
  }

  if (/\b(?:dau hieu|lam sao (?:de )?(?:biet|nhan ra)|can chu y dieu gi|quan sat|chung cu)\b/.test(normalized)) {
    return {
      reply: context === "trust"
        ? "Về lòng tin, hãy để ý lời nói có đi cùng hành động theo thời gian và hai bên có thể trao đổi rõ ràng về điều còn mơ hồ. Bạn có thể ghi lại một việc mình trực tiếp quan sát được."
        : "Hãy chọn một dấu hiệu bạn có thể trực tiếp quan sát, chẳng hạn một việc được thực hiện đúng hẹn hoặc một phản hồi rõ ràng. Dùng điều đó để xem có nên điều chỉnh bước tiếp theo.",
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      whenUnsure: "Thử chọn một việc bạn có thể kiểm tra trực tiếp, như một lời hẹn được giữ. Nếu chưa nghĩ ra ví dụ, bạn có thể để ý một việc cụ thể trong lần trao đổi tới.",
    };
  }

  if (asksForNextStep) {
    const step = knownFirstStep(context);
    return {
      reply: step ?? (action
        ? "Một bước nhỏ từ lá " + middle.nameVi + " là " + action + ". Chọn phần bạn có thể thực hiện hôm nay."
        : middlePrompt),
      reflection: cardPrompt,
      cardNotes,
      concern: context,
      whenUnsure: "Thu nhỏ việc đó đến phần có thể làm trong vài phút. Viết một câu đầu tiên hoặc chọn một thông tin cần biết thêm là đủ để bắt đầu.",
    };
  }

  if (card) {
    return explainCard(card, context);
  }

  if (/\b(?:(?:ba|3) la|ca trai bai)\b/.test(normalized)) {
    return { reply: guidanceForQuestion(reading, context) ?? unsureSteps[reading.topic], cardNotes, concern: context };
  }

  if (concern && concern !== "uncertainty") {
    return { reply: knownFirstStep(concern) ?? unsureSteps[reading.topic], cardNotes, concern: context };
  }

  return {
    reply: (asksToElaborate ? previous?.whenUnsure : undefined)
      ?? knownFirstStep(context)
      ?? reading.guidance
      ?? unsureSteps[reading.topic],
    cardNotes: asksToElaborate ? cardNotes : undefined,
    concern: context,
    whenUnsure: previous?.whenUnsure,
    cardId: previous?.cardId,
  };
}
