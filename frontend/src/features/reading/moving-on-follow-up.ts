export type FollowUpFrequency = "daily" | "all-day" | "sometimes";

export function readFollowUpFrequency(text: string): FollowUpFrequency | undefined {
  const reply = text.replace(/^(?:(?:thi|minh|toi|em|gan nhu) )+/, "")
    .replace(/^(?:(?:van|cu|con) )?nho (?:(?:nguoi (?:ay|do|ta|cu)|anh ay|co ay|ho) )?(?:gan nhu )?/, "")
    .replace(/ (?:(?:minh|toi|em) )?(?:(?:deu|van) )?(?:nho(?: (?:nguoi (?:ay|do|ta|cu)|anh ay|co ay|ho))?|nghi (?:ve|den) ho)$/, "")
    .replace(/ (?:(?:nhat la|dac biet la) )?(?:vao )?(?:luc )?(?:buoi (?:sang|toi)|ban dem|khi (?:o )?mot minh|truoc khi ngu)$/, "");
  if (/^(?:ca ngay|suot ngay|ngay dem|luc nao cung|24 7)(?: (?:luon|ma|vay))?$/.test(reply)) return "all-day";
  if (/^(?:(?:moi|hang) ngay|ngay nao (?:(?:minh|toi|em) )?cung)(?: (?:luon|ma|het|vay|(?:deu )?nhu vay|nua))?$/.test(reply)) return "daily";
  if (/^(?:thinh thoang|doi luc|vai lan)(?: (?:thoi|vay|nho))?$/.test(reply)) return "sometimes";
}

const situations = {
  messaging: {
    pattern: /\b(?:muon|dinh|suyt|lai) (?:nhan tin|nhan lai|nhan cho|nhan tin cho|goi (?:dien )?cho)\b/,
    acknowledgment: "Khi muốn nhắn lại, có lúc thứ bạn mong nhất là được người ấy hồi âm hoặc được nghe mình nói hết một điều còn vướng.",
    steps: [
      "Khi lại muốn nhắn cho người ấy, bạn có thể viết tin vào nháp rồi để điện thoại xuống vài phút. Bạn vẫn có thể quyết định có gửi hay không sau khi đã đọc lại.",
      "Nhìn vào bản nháp và chọn một câu quan trọng nhất. Thử hỏi mình muốn nói điều ấy với họ, muốn nghe một câu trả lời, hay đang cần ai đó lắng nghe ngay lúc này.",
      "Nếu điều bạn cần là có người nghe, bạn có thể nhắn cho một người mình tin rằng hôm nay mình hơi chông chênh và muốn được trò chuyện vài phút.",
    ],
    question: "Lúc muốn nhắn, điều bạn mong nhận được nhất từ cuộc trò chuyện là gì?",
  },
  reminders: {
    pattern: /\b(?:(?:xem|doc|mo|nhin|thay|gap) (?:lai )?(?:anh cu|anh (?:cua )?ho|tin nhan(?: cu)?|do vat cu)|xem lai anh|mo lai anh|vao trang ca nhan|kiem tra trang ca nhan|theo doi ho|bai hat cu|quan cu|noi quen)\b/,
    acknowledgment: "Một tấm ảnh, tin nhắn hay nơi quen có thể kéo cả một đoạn ký ức trở lại. Lúc đó, nỗi nhớ có thể mạnh lên nhanh hơn bạn kịp nhận ra.",
    steps: [
      "Khi muốn đọc lại tin nhắn hay xem lại ảnh, thử hẹn mình chờ mười phút. Trong lúc đó, đặt điện thoại xuống và làm một việc nhỏ hoặc gọi cho người mình tin.",
      "Nếu một vật hay bài nhạc thường khiến bạn bị cuốn theo, bạn có thể cất vật đó hoặc đổi sang bài khác trong hôm nay. Đến khi thấy vững hơn, bạn có thể tự chọn có muốn quay lại với nó lúc ấy không.",
    ],
    question: "Trong những thứ gợi nhớ, có điều nào bạn muốn tạm để sang một bên hôm nay không?",
  },
  seeing: {
    pattern: /\b(?:phai gap|van gap|gap (?:lai )?(?:nguoi ay|ho)|gap nhau (?:hang ngay|moi ngay)|lam chung|hoc cung)\b/,
    acknowledgment: "Nếu vẫn gặp người ấy thường xuyên, bạn có thể thấy khó vì mỗi lần vừa có chút khoảng cách thì chuyện cũ lại hiện ra trước mắt.",
    steps: [
      "Nếu vẫn gặp nhau thường xuyên, bạn có thể giới hạn cuộc trao đổi vào việc cần làm. Chọn trước một câu đơn giản để dùng nếu cuộc trò chuyện chuyển sang chuyện riêng.",
      "Sau lần gặp, dành vài phút đi bộ, ngồi ở chỗ yên hoặc hẹn nói chuyện với người khiến bạn thoải mái. Một khoảng chuyển giữa cuộc gặp và việc tiếp theo có thể giúp bạn lấy lại nhịp.",
    ],
    question: "Điều khiến bạn mệt hơn là lúc gặp trực tiếp, hay khoảng thời gian sau khi hai người đã đi về?",
  },
  evening: {
    pattern: /\b(?:ban dem|buoi toi|toi nay|toi ve|moi toi|toi nao cung|luc toi|luc dem|khuya|truoc khi ngu|(?:luc|khi|moi) di ngu|luc nam xuong|kho ngu|mat ngu|khong ngu duoc)\b|^(?:toi|dem|luc ngu|khi ngu)$/,
    acknowledgment: "Khi ngày đã yên và bớt việc phải để ý, nỗi nhớ có thể nghe rõ hơn. Bạn có thể chuẩn bị một nhịp nhẹ cho lúc đó ngay từ trước khi nằm xuống.",
    steps: [
      "Trước giờ ngủ, cho mình vài phút để viết đang nhớ điều gì và muốn nói câu nào. Bạn có thể để tờ giấy sang một bên và quay lại vào sáng hôm sau.",
      "Sau đó, chọn một việc quen thuộc vừa sức, như pha một cốc nước, nghe một bản nhạc dịu hoặc đọc vài trang sách. Cứ thử một việc và để ý mình thấy dễ chịu hơn ở đoạn nào.",
    ],
    question: "Vào buổi tối, điều khó nhất là lúc vừa ở một mình, khi cầm điện thoại, hay lúc đã nằm xuống?",
  },
  alone: {
    pattern: /\b(?:o mot minh|chi co (?:mot )?minh|khi mot minh|luc mot minh|ve (?:den )?nha|nha vang|co don)\b|^mot minh$/,
    acknowledgment: "Khi chỉ có một mình, khoảng trống đó có thể khiến bạn nhớ rõ những lúc từng có người ấy bên cạnh.",
    steps: [
      "Chọn một khoảnh khắc bạn thường ở một mình và hẹn trước một việc cho lúc đó, chẳng hạn nấu một món quen, ra ngoài vài phút hoặc gọi cho người bạn hay nói chuyện.",
      "Khi nỗi nhớ lại tới, bạn có thể tự hỏi mình đang thiếu tiếng nói chuyện, một nếp sinh hoạt quen, hay cảm giác có người hỏi han. Mỗi nhu cầu có thể được chăm bằng một việc khác nhau.",
    ],
    question: "Trong khoảng thời gian ở một mình, bạn nhớ người ấy nhất vì điều gì họ từng mang vào ngày của bạn?",
  },
  selfBlame: {
    pattern: /\b(?:tu trach|trach minh|day dut|gia nhu|minh sai|toi sai|loi cua (?:minh|toi)|sai lam|hoi han|hoi tiec)\b/,
    acknowledgment: "Khi đầu óc cứ quay về một đoạn có thể làm khác, việc tiếc nuối dễ lẫn với việc tự trách. Bạn có thể nhìn kỹ một việc cụ thể mà mình muốn rút kinh nghiệm.",
    steps: [
      "Chia một trang giấy làm hai phần. Ở phần đầu, ghi một điều bạn thực sự muốn làm khác. Ở phần sau, ghi điều bạn chưa biết hoặc nằm ngoài phần mình quyết định.",
      "Chọn một câu hướng về phía trước, chẳng hạn “Lần tới, mình muốn nói ra điều đó sớm hơn.” Một câu như vậy đủ để giữ lại điều mình học được hôm nay.",
    ],
    question: "Trong đoạn hay nhớ lại, điều nào bạn muốn hiểu rõ hơn về cách mình đã phản ứng?",
  },
  morning: {
    pattern: /\b(?:buoi sang|moi sang|sang nao cung|luc thuc day|khi thuc day|vua thuc day|luc moi day|sang (?:som|vua day))\b|^sang$/,
    acknowledgment: "Nếu nỗi nhớ thường đến ngay khi vừa thức dậy, bạn có thể thấy mình phải mang theo nó từ việc đầu tiên trong ngày.",
    steps: [
      "Chuẩn bị từ tối nay một việc nhỏ cho lúc vừa thức dậy, như đặt sẵn cốc nước hoặc mở rèm. Có sẵn thứ để bắt đầu giúp bạn có chỗ đặt sự chú ý trong vài phút đầu.",
      "Nếu bạn muốn kiểm tra tin nhắn ngay khi thức dậy, hãy thử làm xong việc đã chọn rồi mới quyết định. Bạn có thể để ý xem hai thời điểm ấy khác nhau thế nào.",
    ],
    question: "Buổi sáng, việc đầu tiên nào từng khiến bạn thấy mình lấy lại được một chút nhịp sống?",
  },
} satisfies Record<string, { pattern: RegExp; acknowledgment: string; steps: string[]; question: string }>;

type Situation = keyof typeof situations;

export type MovingOnContext = {
  frequency?: FollowUpFrequency;
  situation?: Situation;
};

export function readMovingOnSituation(text: string): Situation | undefined {
  const names = Object.keys(situations) as Situation[];
  return names.find((name) => situations[name].pattern.test(text));
}

const frequencyReplies: Record<FollowUpFrequency, string> = {
  daily: "Ngày nào nỗi nhớ cũng quay lại thì có thể mệt thật. Bạn vừa phải đi qua những việc thường ngày, vừa có những lúc lòng quay về người ấy. Hôm nay, mình có thể bắt đầu từ cách giúp bạn đi qua một lần nhớ cụ thể.",
  "all-day": "Nếu gần như cả ngày đầu óc đều quay về người ấy, từng việc bình thường cũng có thể thấy khó hơn. Bạn có thể thử tính theo từng khoảng nhỏ, như lúc ăn hoặc lúc chuẩn bị nghỉ, rồi chọn một khoảng dễ chăm nhất.",
  sometimes: "Có những lúc nỗi nhớ trở lại bất chợt, dù trước đó bạn đã thấy dễ chịu hơn. Thử nhớ lại lần gần nhất và điều gì đã giúp bạn lấy lại nhịp sau đó.",
};

const frequencySteps: Record<FollowUpFrequency, string[]> = {
  daily: [
    "Khi chợt nhớ, ghi một dòng về điều vừa khơi nỗi nhớ. Nếu một bài đăng hay lời người khác kể làm bạn nghĩ nhiều, thử ghi riêng điều bạn thấy và điều mình đang đoán.",
    "Nếu có đoạn trò chuyện cứ lặp lại trong đầu, hãy viết một câu bạn còn muốn nói và để tờ giấy sang một bên. Sau đó, chọn một việc trong vài phút như đi ra ngoài hoặc gọi cho người bạn tin.",
    "Cuối ngày, nghĩ lại một lúc bạn vẫn làm được điều có ích cho mình trong khi còn nhớ. Bạn có thể lấy khoảnh khắc đó làm điểm tựa cho ngày mai.",
  ],
  "all-day": [
    "Chọn một khoảng ngắn để chăm mình trước, chẳng hạn tới khi ăn xong hoặc đi bộ một vòng. Một việc trọn vẹn là đủ cho khoảng đó.",
    "Nếu đầu óc lại tua chuyện cũ, ghi vài từ về điều vừa khơi nỗi nhớ rồi quay về việc đang làm. Bạn có thể đọc lại sau nếu muốn biết kiểu tình huống nào hay khiến mình chông chênh.",
  ],
  sometimes: [
    "Chọn lần gần đây nhất bạn bất chợt nhớ. Hãy để ý thứ ngay trước đó đã gợi ký ức, như âm nhạc, một giờ trong ngày hoặc một cuộc gặp.",
    "Chuẩn bị một việc nhẹ cho lần tới. Bạn có thể đặt một bài nhạc khác, thay đổi chỗ đang ngồi hoặc rủ một người bạn làm gì đó cùng mình.",
  ],
};

const generalSteps = [
  "Khi nỗi nhớ đến, thử phân biệt điều mình đang nhớ là người ấy, một thói quen hai người từng có, hay cảm giác được ở cạnh ai đó. Gọi được tên một điều là đủ.",
  "Chọn một việc vừa sức có thể làm ngay sau đó. Nếu đang ở một mình, bạn có thể mở cửa lấy chút gió, ăn một bữa hoặc nhắn cho người mình tin.",
];

export function movingOnReply(
  details: MovingOnContext,
  current: MovingOnContext,
  mode: "sharing" | "next-step" | "elaborate" | "question",
) {
  const situation = details.situation ? situations[details.situation] : undefined;
  const frequency = details.frequency;
  let reply = mode === "sharing"
    ? "Nhớ một người từng quan trọng có thể làm cả một ngày trở nên nặng lòng. Bạn có thể cho mình thời gian để nỗi nhớ dịu dần."
    : "Khi một người từng quan trọng, nỗi nhớ có thể trở lại cả vào những lúc bạn tưởng mình đã ổn hơn. Hôm nay, việc cần làm có thể chỉ là giúp mình dễ chịu hơn một chút.";

  if (current.frequency) reply = frequencyReplies[current.frequency];
  if (situation && current.situation) {
    reply = (frequency === "daily" ? "Bạn nói nỗi nhớ quay lại mỗi ngày. " : "") + situation.acknowledgment;
  }
  if (mode === "elaborate" && !current.frequency && !current.situation) {
    reply = frequency === "daily"
      ? "Vì nỗi nhớ lặp lại mỗi ngày, bạn có thể thử để ý xem mỗi lần mình đang nhớ người ấy hay nhớ khoảng thời gian từng có họ bên cạnh. Có lần bạn chỉ cần được lắng nghe, có lần bạn cần một cách khác để đi qua một giờ quen thuộc trong ngày."
      : "Bạn có thể nhìn kỹ lần gần nhất nỗi nhớ quay lại. Điều xảy ra trước đó và điều bạn đang cần lúc ấy cho mình hai manh mối khác nhau để chọn việc tiếp theo.";
  }

  const steps = current.frequency && !current.situation ? frequencySteps[current.frequency]
    : situation?.steps ?? (frequency ? frequencySteps[frequency] : generalSteps);
  const reflection = current.frequency && !current.situation
    ? "Khi nỗi nhớ trở lại, thường có điều gì diễn ra ngay trước đó khiến bạn chợt nhớ đến người ấy?"
    : situation?.question ?? "Bạn thường thấy nhớ người ấy nhất vào lúc nào?";

  return {
    reply,
    steps: mode === "elaborate" && !current.situation && !current.frequency
      ? [
        "Bạn có thể nghĩ đến lần gần nhất nỗi nhớ quay lại. Tách riêng điều đã xảy ra, điều bạn đã nghĩ về nó, và điều bạn cần ngay lúc ấy.",
        "Nếu vẫn phân vân sẽ làm gì, hãy chọn một hành động bạn có thể làm trong vài phút và có quyền đổi ý sau đó. Chẳng hạn viết một dòng rồi đi ăn, hoặc đợi một lúc trước khi nhắn.",
      ]
      : steps,
    reflection: mode === "next-step" && !situation && !frequency
      ? "Hôm nay, hãy chọn một lúc bạn hay nhớ người ấy và chuẩn bị một việc nhỏ cho lúc đó."
      : reflection,
    connection: frequency === "daily"
      ? "Khi đọc chung, thử mang điều lá đầu gợi ra vào lúc bạn nhận thấy chuyện ở lá giữa lặp lại. Lá cuối cho bạn một hướng để khép lại lần suy nghĩ đó và quay về việc đang làm."
      : "Đọc cùng nhau, ba lá gợi bạn để ý điều khiến nỗi nhớ quay lại và chọn một cách chăm mình ngay trong tình huống đó.",
  };
}
