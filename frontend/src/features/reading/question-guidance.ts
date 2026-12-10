import type { Reading } from "@/lib/readings";

const concerns = [
  {
    id: "moving-on",
    pattern: /\b(?:move on|buong (?:bo|duoc) (?:mot |1 )?(?:nguoi(?: (?:ay|do|kia|cu|yeu cu))?|anh ay|co ay|moi tinh|moi quan he)|(?:buoc tiep|vuot qua) sau (?:khi )?(?:chia tay|ly hon)|vuot qua (?:noi buon |cam giac )?(?:sau |vi )?(?:chia tay|that tinh)|(?:bot|ngung|het) (?:nho|nghi (?:ve|den)) (?:nguoi (?:ay|do|kia|cu|yeu cu)|anh ay|co ay|ho))\b/,
    step: "Nỗi nhớ một người từng quan trọng thường nguôi dần theo thời gian. Bạn có thể bắt đầu bằng cách để ý lúc nỗi nhớ hay quay lại và chọn một việc nhỏ để chăm mình trong lúc đó.",
    explanation: "Khi nhớ một người, bạn có thể đang nhớ cả những thói quen từng có cùng họ. Chẳng hạn, đến giờ hai người hay nhắn tin, khoảng thời gian trống có thể khiến nỗi nhớ rõ hơn. Nhận ra lúc nào điều đó xảy ra sẽ giúp bạn biết mình cần gì ngay lúc ấy.",
  },
  {
    id: "reconnect",
    pattern: /\b(?:(?:co nen|muon|lieu co the) (?:quay lai|tai hop|yeu lai)(?! (?:lam|hoc|cong viec|truong))|(?:quay lai|tai hop|noi lai lien lac|nhan tin) (?:voi |cho )?(?:nguoi (?:yeu )?cu|ban trai cu|ban gai cu|vo cu|chong cu|nyc|ny cu))\b/,
    step: "Nếu đang cân nhắc quay lại, hãy viết ra điều khiến hai người xa nhau và một dấu hiệu thực tế cho thấy điều đó đã thay đổi. Dấu hiệu ấy có thể giúp bạn chọn có nên kết nối lại.",
    explanation: "Nhớ những lúc vui và tự hỏi liệu chuyện cũ có lặp lại là hai điều có thể xuất hiện cùng lúc. Nếu trước đây hai người khó nói chuyện khi bất đồng, hãy để ý xem bây giờ cả hai có sẵn sàng lắng nghe về chính chuyện đó không.",
  },
  {
    id: "separation",
    pattern: /\b(?:co nen (?:chia tay|ly hon|li hon|dung lai|ket thuc moi quan he)|muon (?:chia tay|ly hon|li hon)|co nen o lai trong moi quan he)\b/,
    step: "Khi cân nhắc tiếp tục hay dừng một mối quan hệ, hãy viết một điều bạn cần để thấy được tôn trọng và điều thực tế có thể thay đổi. Bạn có thể dựa vào đó để chọn bước vừa sức.",
    explanation: "Quyết định này có thể khó vì bạn còn quý nhiều điều trong mối quan hệ và cũng có phần đang làm bạn mệt. Một tình huống gần đây sẽ giúp bạn thấy rõ nhu cầu nào của mình đang được đáp ứng và điều gì vẫn còn lặp lại.",
  },
  {
    id: "trust",
    pattern: /\b(?:ngoai tinh|cap bo|cam sung|nguoi thu ba|phan boi|lua doi|noi doi|giau giem|mat (?:long|niem) tin|khong (?:con )?tin (?:tuong|vo|chong|nguoi yeu)|nghi ngo (?:vo|chong|nguoi yeu))\b/,
    step: "Khi lòng tin đang lung lay, bạn có thể viết riêng điều mình biết rõ, điều còn muốn làm rõ và giới hạn cần giữ. Chọn một câu hỏi cụ thể để trao đổi khi bạn thấy sẵn sàng.",
    explanation: "Một chuyện làm bạn nghi ngờ có thể kéo theo nhiều suy đoán. Nếu lời nói và việc làm có vẻ lệch nhau, hãy nghĩ đến lần cụ thể nhất bạn thấy điều đó. Bạn sẽ dễ biết điều gì nên hỏi và điều gì cần thêm thời gian để quan sát.",
  },
  {
    id: "career-change",
    pattern: /\b(?:nghi viec|bo viec|nhay viec|doi (?:cong viec|viec|nghe)|chuyen (?:viec|nghe|nganh|bo phan|cho lam)|nhan (?:viec moi|loi moi lam viec)|cong viec moi)\b/,
    step: "Với quyết định đổi việc, hãy chọn một tiêu chí quan trọng như thời gian, thu nhập hay cơ hội học hỏi. Tìm một thông tin thực tế để so công việc hiện tại với hướng bạn đang cân nhắc.",
    explanation: "Khi nghĩ đến đổi việc, bạn có thể đang muốn thay đổi một điều cụ thể ở chỗ làm hiện tại. Ví dụ, nếu điều khiến bạn mệt là thường xuyên làm ngoài giờ, hỏi trước về lịch làm ở nơi mới sẽ giúp bạn biết việc chuyển chỗ có giải quyết đúng vấn đề không.",
  },
  {
    id: "job-search",
    pattern: /\b(?:tim viec|xin viec|chua co viec|that nghiep|ung tuyen|phong van|nop (?:don|ho so))\b/,
    step: "Với việc tìm việc, bạn có thể chọn một yêu cầu trong tin tuyển dụng và chuẩn bị một ví dụ ngắn về kinh nghiệm liên quan. Đó là một bước có thể làm ngay trong lúc chờ phản hồi.",
    explanation: "Chờ phản hồi dễ khiến bạn bận tâm vì thời điểm họ trả lời nằm ngoài phần bạn quyết định. Một yêu cầu trong tin đăng cho bạn một chỗ cụ thể để chuẩn bị. Ví dụ, nếu họ cần người phối hợp nhóm, hãy nhớ một lần bạn đã cùng người khác hoàn thành việc đúng hạn.",
  },
  {
    id: "workload",
    pattern: /\b(?:qua tai|qua nhieu viec|lam viec qua suc|ap luc (?:o cho lam|cong viec)|deadline|tang ca|kien suc (?:vi viec|vi cong viec))\b/,
    step: "Nếu việc đang dồn lại, hãy chọn một đầu việc có thể dời hoặc san sẻ. Nói rõ thời hạn hiện tại và đề nghị một cách chia lại việc mà bạn thực sự làm được.",
    explanation: "Khi nhiều đầu việc đến cùng lúc, chúng dễ có vẻ khẩn cấp như nhau. Bạn có thể nhìn xem việc nào có hạn gần nhất hoặc đang khiến người khác phải chờ. Một việc đã xác định được thời hạn thường dễ trao đổi hơn cảm giác ‘cái gì cũng gấp’.",
  },
  {
    id: "workplace",
    pattern: /\b(?:dong nghiep|cap tren|quan ly (?:cua toi|cua minh)|sep (?:cua toi|cua minh|ghet|khong|mang)|bi danh gia o cho lam|thang chuc|tang luong)\b/,
    step: "Với chuyện ở chỗ làm, hãy ghi một tình huống cụ thể và điều bạn muốn thay đổi. Dùng ví dụ đó để hỏi người liên quan về kỳ vọng hoặc bước tiếp theo.",
    explanation: "Một việc ở chỗ làm có thể trở nên căng thẳng khi mỗi người hiểu trách nhiệm hoặc thời hạn theo một cách. Ví dụ, nếu bạn nhận lại một bản sửa mà chưa rõ cần sửa đến mức nào, hỏi về một tiêu chí cụ thể sẽ giúp hai bên dễ nói cùng một chuyện.",
  },
  {
    id: "study",
    pattern: /\b(?:thi cu|ky thi|thi rot|thi truot|on thi|hoc hanh|bai tap|chon (?:nganh|truong)|tot nghiep|diem so)\b/,
    step: "Với chuyện học, hãy chọn phần đang làm bạn vướng nhất và thử một buổi học ngắn. Ghi điều đã hiểu và một câu cụ thể bạn cần hỏi thêm.",
    explanation: "Thấy khó với cả một môn học là cảm giác rất rộng. Thử nhìn vào một bài bạn từng làm và đánh dấu đúng bước mình bắt đầu bí. Như vậy bạn sẽ biết nên ôn kiến thức nào hoặc nhờ ai giải thích chỗ nào.",
  },
  {
    id: "money",
    pattern: /\b(?:tai chinh|tien bac|thieu tien|mat tien|chi tieu|tiet kiem|tra no|khoan no|no nan|vay tien)\b/,
    step: "Với chuyện tiền bạc, hãy ghi khoản đang khiến bạn lo, mốc cần xử lý và số liệu còn thiếu. Bắt đầu từ phần bạn có thể kiểm tra được hôm nay.",
    explanation: "Nỗi lo tiền bạc dễ lớn lên khi nhiều khoản dồn vào một chỗ. Ví dụ, nếu bạn đang chờ biết số tiền hoặc hạn của một khoản, tra lại thông tin đó sẽ làm rõ phần nào cần xử lý trước và phần nào còn thời gian.",
  },
  {
    id: "after-breakup",
    pattern: /\b(?:chia tay|ly hon|li hon|nguoi yeu cu|ban trai cu|ban gai cu|vo cu|chong cu|nyc|ny cu)\b/,
    step: "Khi một chuyện tình vẫn còn khiến bạn bận lòng, hãy gọi tên điều bạn còn tiếc và chọn một việc nhỏ giúp mình ổn hơn hôm nay. Cho mình thời gian trước khi quyết định có liên lạc lại.",
    explanation: "Sau khi chia tay, điều khó có thể là mất đi một người để hỏi han mỗi ngày, hoặc một câu chuyện chưa kịp khép lại. Gọi tên phần bạn đang tiếc nhất có thể giúp bạn hiểu vì sao có lúc mình đặc biệt muốn tìm lại sự quen thuộc đó.",
  },
  {
    id: "family",
    pattern: /\b(?:gia dinh|bo me|ba me|cha me|me chong|me vo|cham con|nuoi con|anh chi em|nguoi than)\b/,
    step: "Với chuyện trong gia đình, hãy chọn một việc cụ thể bạn muốn mọi người hiểu hoặc san sẻ. Bạn có thể bắt đầu bằng một lời đề nghị vừa sức với mình và với người nghe.",
    explanation: "Người thân có thể thấy bạn vẫn làm được mọi việc mà chưa biết bạn đang cần giúp ở đâu. Gọi tên một việc cụ thể, chẳng hạn một buổi cần ai đó làm cùng, sẽ giúp họ dễ hiểu bạn đang mong điều gì.",
  },
  {
    id: "conflict",
    pattern: /\b(?:cai nhau|cai va|mau thuan|bat dong|gian nhau|gian toi|gian minh|bi hieu lam|xin loi|lam lanh)\b/,
    step: "Sau một bất đồng, bạn có thể tách điều đã xảy ra khỏi cách mỗi người hiểu chuyện đó. Chọn một điểm muốn làm rõ rồi nói về cảm nhận của mình bằng một câu cụ thể.",
    explanation: "Sau một lần cãi nhau, một câu nói có thể đọng lại lâu hơn chính việc hai người đang bàn. Nếu muốn nói lại, bạn có thể chọn câu hoặc hành động cụ thể khiến mình thấy bị tổn thương. Điều đó giúp bạn gọi tên phần cần được lắng nghe trước.",
  },
  {
    id: "connection",
    pattern: /\b(?:to tinh|crush|hen ho|thich (?:anh ay|co ay|ban ay|nguoi ay|mot nguoi)|co tinh cam|yeu tham|mo long|tim nguoi yeu|co thich (?:toi|minh|em)|lam quen|quen (?:mot|1) nguoi|quen nguoi moi|(?:muon|nen|lam sao de) quen (?:anh|co|ban) ay)\b/,
    step: "Khi muốn hiểu một kết nối mới, bạn có thể mở lời bằng một lời mời đơn giản. Để ý cách hai người thực sự đáp lại nhau qua thời gian.",
    explanation: "Khi mới để ý ai đó, một tín hiệu nhỏ có thể khiến mình nghĩ rất nhiều. Một lời mời nhẹ hoặc một cuộc trò chuyện ngắn giúp bạn thấy hai người có thoải mái khi chủ động tìm đến nhau không. Bạn có thể quan sát điều đó qua vài lần gặp.",
  },
  {
    id: "decision",
    pattern: /\b(?:co nen|nen chon|phan van|tien thoai luong nan|hai lua chon|chon cach nao|dung hay tiep tuc|nen quyet dinh)\b/,
    step: "Hãy viết hai lựa chọn bạn đang cân nhắc và một tiêu chí thật sự quan trọng với mình. Chọn điều bạn còn cần tìm hiểu để có thể so hai hướng rõ hơn.",
    explanation: "Hai lựa chọn đều có thể có điểm khiến bạn muốn giữ. Nếu một lựa chọn cho bạn thêm thời gian và lựa chọn kia cho bạn cơ hội học hỏi, hãy xem điều nào đang cần hơn trong hoàn cảnh của mình. Thêm một thông tin thực tế có thể giúp bạn cân nhắc dễ hơn.",
  },
  {
    id: "conversation",
    pattern: /\b(?:noi (?:chuyen|voi|the nao|ra sao)|mo loi|bay to|chia se voi|hoi thang|nen nhan (?:tin|gi))\b/,
    step: "Nếu điều khó là mở lời, hãy chọn một điểm mình muốn người kia hiểu. Bạn có thể viết thử một câu về điều đã xảy ra và điều mình mong được trao đổi.",
    explanation: "Khó mở lời đôi khi vì bạn đang cố nói hết nhiều chuyện trong cùng một lần. Chọn một việc đã xảy ra và nói việc ấy ảnh hưởng đến bạn thế nào sẽ cho người nghe một chỗ cụ thể để bắt đầu trả lời.",
  },
  {
    id: "uncertainty",
    pattern: /\b(?:tai sao|vi sao|khong hieu|chua ro|lam sao de biet|chuyen gi dang xay ra)\b/,
    step: "Chọn một điều bạn chưa hiểu và viết nó thành câu hỏi cụ thể. Tìm một dấu hiệu hoặc một người có thể giúp bạn kiểm tra cách mình đang hiểu chuyện đó.",
    explanation: "Khi thiếu thông tin, cùng một việc có thể được hiểu theo nhiều cách. Bạn có thể bắt đầu từ một chi tiết mình đã thấy hoặc nghe, rồi xác định phần nào vẫn còn là suy đoán. Phần đó là chỗ nên hỏi thêm.",
  },
  {
    id: "overwhelm",
    pattern: /\b(?:dang lo|lo qua|bat an|lo lang|met moi|cang thang|mat phuong huong|buon qua|roi boi|khong biet lam (?:gi|sao))\b/,
    step: "Nếu có nhiều điều đang khiến bạn bận lòng, bạn có thể chọn điều cấp thiết nhất và viết một việc nhỏ mình làm được trong hôm nay. Để những việc còn lại sang lần nhìn lại tiếp theo.",
    explanation: "Khi nhiều chuyện cùng làm bạn lo, ý nghĩ có thể nhảy từ việc này sang việc khác. Chọn một tình huống gần đây, rồi xem lúc ấy bạn cần nghỉ, cần ai đó nghe hay cần giải quyết một việc cụ thể. Biết mình đang cần gì giúp việc tiếp theo dễ chọn hơn.",
  },
] as const;

export type QuestionConcern = (typeof concerns)[number]["id"];

export function normalizeQuestion(question: string): string {
  return question.toLowerCase().normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function identifyQuestionConcern(question: string): QuestionConcern | undefined {
  const normalized = normalizeQuestion(question);
  const mentionsSomeone = /\bquen (?:di |duoc )?(?:(?:mot |1 )?(?:nguoi|moi tinh|moi quan he)|(?:anh|co|ban) ay|vo cu|chong cu|ho|nyc)\b/.test(normalized);
  const explicitlyForgetting = /(?:^|[^\p{L}])quên(?=[^\p{L}]|$)/iu.test(question.normalize("NFC"));
  if (mentionsSomeone && (explicitlyForgetting || /\bquen di\b/.test(normalized))) return "moving-on";

  const withoutAccents = !/[đĐ]|\p{M}/u.test(question.normalize("NFD"));
  if (withoutAccents && /\b(?:lam sao de|lam cach nao de|muon|cach de|khong the) quen (?:duoc )?(?:(?:mot|1) nguoi\b(?! moi\b)|nguoi yeu cu\b|nyc\b)/.test(normalized)) {
    return "moving-on";
  }

  return concerns.find(({ pattern }) => pattern.test(normalized))?.id;
}

export function stepForConcern(concern?: QuestionConcern): string | undefined {
  return concerns.find(({ id }) => id === concern)?.step;
}

export function explanationForConcern(concern?: QuestionConcern): string | undefined {
  return concerns.find(({ id }) => id === concern)?.explanation;
}

export function guidanceForQuestion(reading: Reading, concern?: QuestionConcern): string | undefined {
  const step = stepForConcern(concern);
  if (reading.spread !== "THREE") {
    const readingNotes = concern === "moving-on"
      ? reading.cards.flatMap((card) => card.followUp?.movingOn
        ? [`Ở vị trí ${card.position.toLowerCase()}, ${card.nameVi} gợi bạn thử một cách đi tiếp. ${card.followUp.movingOn}`] : [])
      : [];
    return [...(readingNotes.length ? readingNotes : [reading.guidance]), step].filter(Boolean).join("\n\n") || undefined;
  }
  const [first, middle, last] = reading.cards;
  const variant = (reading.readingId.codePointAt(0) ?? 0) % 3;

  if (concern === "moving-on") {
    const [firstNote, middleNote, lastNote] = reading.cards.map((card) => card.followUp?.movingOn);
    if (firstNote && middleNote && lastNote) {
      return [
        `${first.nameVi} gợi một cách nhìn lại điều bạn vẫn mang theo. ${firstNote}\n\nKhi nỗi nhớ quay lại, ${middle.nameVi} gợi bạn thử một hướng khác. ${middleNote}\n\nĐể chọn cách đi tiếp, hãy xem lời nhắc của ${last.nameVi}. ${lastNote}`,
        `${middle.nameVi} dành cho điều đang khiến bạn bận lòng lúc này. ${middleNote}\n\n${first.nameVi} giúp bạn nhìn lại một phần chuyện đã qua. ${firstNote}\n\nTừ đó, thử cân nhắc gợi ý của ${last.nameVi}. ${lastNote}`,
        `Nếu muốn bắt đầu từ một việc mình có thể làm hôm nay, hãy đọc ${last.nameVi} trước. ${lastNote}\n\n${first.nameVi} gợi thêm cách hiểu về những gì bạn còn nhớ. ${firstNote}\n\n${middle.nameVi} nhắc bạn để ý cảm giác của mình ngay lúc này. ${middleNote}`,
      ][variant];
    }
  }

  const parts = reading.guidanceParts;
  const guidance = parts
    ? [
      `${first.nameVi} gợi bạn nhìn lại ${parts.firstFocus}. Với ${middle.nameVi}, bạn có thể ${parts.action}. ${last.nameVi} nhắc bạn cân nhắc ${parts.lastFocus} trước khi đi tiếp.`,
      `Bạn có thể bắt đầu từ gợi ý của ${middle.nameVi} và thử ${parts.action}. Khi xem lại bước đó, hãy để ý ${parts.firstFocus} qua ${first.nameVi}, rồi cân nhắc ${parts.lastFocus} mà ${last.nameVi} gợi ra.`,
      `${last.nameVi} đưa sự chú ý về ${parts.lastFocus}. Để biết bước nào vừa sức, hãy nhìn lại ${parts.firstFocus} qua ${first.nameVi}. ${middle.nameVi} gợi một việc bạn có thể thử là ${parts.action}.`,
    ][variant]
    : reading.guidance;

  return guidance && step ? guidance + "\n\n" + step : guidance ?? step;
}
