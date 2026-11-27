import { useSyncExternalStore } from "react";
import type { Lang } from "./takehome";

/**
 * The patient's "quick check" (understanding before and after exploring) and the
 * drop-schedule reminder. Both stay on the viewer's device in this demo.
 * Translations are demo drafts for review by a qualified medical translator.
 */

export interface QuizQ {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

interface PatientText {
  quiz: {
    head: string;
    intro: string;
    start: string;
    again: string;
    before: string;
    after: string;
    of: (n: number) => string;
    next: string;
    finish: string;
    doneBefore: (s: number) => string;
    result: (b: number, a: number) => string;
    correct: string;
    notQuite: string;
    reset: string;
    privacy: string;
    questions: QuizQ[];
  };
  rem: {
    head: string;
    set: string;
    dose: string;
    time: string;
    add: string;
    added: string;
    failed: string;
    tonight: string;
    done: string;
    mark: string;
    week: string;
    safety: string;
    event: string;
    days: string[];
  };
}

export const PT: Record<Lang, PatientText> = {
  en: {
    quiz: {
      head: "Quick check",
      intro: "Three quick questions. Answer once before you explore and once after. It shows you, and your optometrist, what the visit helped explain.",
      start: "Start the quick check",
      again: "Take it again",
      before: "Before exploring",
      after: "After exploring",
      of: (n) => `Question ${n} of 3`,
      next: "Next",
      finish: "See my result",
      doneBefore: (s) => `You got ${s} of 3. Now explore your results below, then come back and take the check again.`,
      result: (b, a) => `Before: ${b} of 3 · After: ${a} of 3`,
      correct: "Correct.",
      notQuite: "Not quite.",
      reset: "Start over",
      privacy: "In this demo your answers stay on this device.",
      questions: [
        {
          q: "What does the optic nerve do?",
          options: ["Carries signals from your eye to your brain", "Makes tears to keep your eye wet", "Changes the color of your eye"],
          answer: 0,
          why: "The optic nerve is a cable of about 1.2 million fibers that carries what your eye sees to your brain.",
        },
        {
          q: "Why does your plan include a nightly eye drop?",
          options: ["To lower the pressure in your eye and protect the optic nerve", "To bring back vision that is already lost", "To treat dry, itchy eyes"],
          answer: 0,
          why: "The drop lowers eye pressure, which helps protect the nerve fibers you still have. It can't bring back lost vision, so using it every night matters.",
        },
        {
          q: "How does the most common type of glaucoma usually change vision?",
          options: ["Slowly, starting at the edges, often with no pain", "Suddenly, with strong eye pain", "It only blurs reading up close"],
          answer: 0,
          why: "It usually starts at the edges of vision without pain, which is why regular checkups matter even when you feel fine.",
        },
      ],
    },
    rem: {
      head: "Your drop schedule",
      set: "Set by your optometrist",
      dose: "1 drop · right eye · every night at bedtime",
      time: "Reminder time",
      add: "Add a daily reminder to my calendar",
      added: "Calendar file ready. Open it to add the reminder.",
      failed: "Couldn't save the calendar file here.",
      tonight: "Tonight's drop",
      done: "Done ✓",
      mark: "Mark as done",
      week: "Last 7 nights",
      safety: "Use your drops exactly as prescribed. Don't stop or change them without talking to your optometrist.",
      event: "Eye drop: 1 drop, right eye",
      days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    },
  },
  es: {
    quiz: {
      head: "Prueba rápida",
      intro: "Tres preguntas rápidas. Contéstelas una vez antes de explorar y otra después. Así usted y su optometrista ven qué ayudó a explicar la visita.",
      start: "Empezar la prueba",
      again: "Hacerla de nuevo",
      before: "Antes de explorar",
      after: "Después de explorar",
      of: (n) => `Pregunta ${n} de 3`,
      next: "Siguiente",
      finish: "Ver mi resultado",
      doneBefore: (s) => `Acertó ${s} de 3. Ahora explore sus resultados abajo y luego vuelva a hacer la prueba.`,
      result: (b, a) => `Antes: ${b} de 3 · Después: ${a} de 3`,
      correct: "Correcto.",
      notQuite: "No exactamente.",
      reset: "Empezar de nuevo",
      privacy: "En esta demostración sus respuestas se quedan en este dispositivo.",
      questions: [
        {
          q: "¿Qué hace el nervio óptico?",
          options: ["Lleva señales del ojo al cerebro", "Produce lágrimas para mantener el ojo húmedo", "Cambia el color del ojo"],
          answer: 0,
          why: "El nervio óptico es un cable de unos 1.2 millones de fibras que lleva lo que ve su ojo hasta el cerebro.",
        },
        {
          q: "¿Por qué su plan incluye una gota cada noche?",
          options: ["Para bajar la presión del ojo y proteger el nervio óptico", "Para recuperar la visión que ya se perdió", "Para tratar ojos secos y con comezón"],
          answer: 0,
          why: "La gota baja la presión del ojo y ayuda a proteger las fibras que todavía tiene. No recupera la visión perdida, por eso es importante usarla cada noche.",
        },
        {
          q: "¿Cómo suele cambiar la visión el tipo más común de glaucoma?",
          options: ["Poco a poco, empezando por los lados, a menudo sin dolor", "De repente, con dolor fuerte en el ojo", "Solo hace borrosa la lectura de cerca"],
          answer: 0,
          why: "Suele empezar por los bordes de la visión y sin dolor; por eso las revisiones son importantes aunque se sienta bien.",
        },
      ],
    },
    rem: {
      head: "Horario de sus gotas",
      set: "Indicado por su optometrista",
      dose: "1 gota · ojo derecho · cada noche al acostarse",
      time: "Hora del recordatorio",
      add: "Agregar un recordatorio diario a mi calendario",
      added: "Archivo de calendario listo. Ábralo para agregar el recordatorio.",
      failed: "No se pudo guardar el archivo de calendario aquí.",
      tonight: "La gota de esta noche",
      done: "Hecho ✓",
      mark: "Marcar como hecho",
      week: "Últimas 7 noches",
      safety: "Use sus gotas tal como se las recetaron. No las suspenda ni las cambie sin hablar con su optometrista.",
      event: "Gota para los ojos: 1 gota, ojo derecho",
      days: ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"],
    },
  },
  vi: {
    quiz: {
      head: "Kiểm tra nhanh",
      intro: "Ba câu hỏi ngắn. Trả lời một lần trước khi xem và một lần sau đó. Điều này cho bạn và bác sĩ thấy lần khám đã giúp giải thích được những gì.",
      start: "Bắt đầu kiểm tra",
      again: "Làm lại",
      before: "Trước khi xem",
      after: "Sau khi xem",
      of: (n) => `Câu ${n} / 3`,
      next: "Tiếp",
      finish: "Xem kết quả",
      doneBefore: (s) => `Bạn trả lời đúng ${s}/3. Bây giờ hãy xem kết quả của bạn bên dưới, rồi quay lại làm bài kiểm tra lần nữa.`,
      result: (b, a) => `Trước: ${b}/3 · Sau: ${a}/3`,
      correct: "Đúng rồi.",
      notQuite: "Chưa đúng.",
      reset: "Làm lại từ đầu",
      privacy: "Trong bản minh họa này, câu trả lời của bạn chỉ lưu trên thiết bị này.",
      questions: [
        {
          q: "Dây thần kinh thị giác có chức năng gì?",
          options: ["Truyền tín hiệu từ mắt lên não", "Tạo nước mắt để giữ ẩm cho mắt", "Thay đổi màu mắt"],
          answer: 0,
          why: "Dây thần kinh thị giác giống như một sợi cáp gồm khoảng 1,2 triệu sợi, truyền những gì mắt nhìn thấy lên não.",
        },
        {
          q: "Vì sao kế hoạch của bạn có thuốc nhỏ mắt mỗi tối?",
          options: ["Để hạ áp lực trong mắt và bảo vệ dây thần kinh thị giác", "Để lấy lại phần thị lực đã mất", "Để chữa khô mắt, ngứa mắt"],
          answer: 0,
          why: "Thuốc giúp hạ áp lực mắt, bảo vệ những sợi thần kinh còn lại. Thuốc không lấy lại được thị lực đã mất, vì vậy cần dùng đều mỗi tối.",
        },
        {
          q: "Loại tăng nhãn áp phổ biến nhất thường làm thay đổi tầm nhìn như thế nào?",
          options: ["Từ từ, bắt đầu từ vùng rìa, thường không đau", "Đột ngột, kèm đau mắt dữ dội", "Chỉ làm mờ khi đọc gần"],
          answer: 0,
          why: "Bệnh thường bắt đầu ở rìa tầm nhìn và không gây đau, vì vậy cần khám định kỳ ngay cả khi thấy bình thường.",
        },
      ],
    },
    rem: {
      head: "Lịch nhỏ thuốc của bạn",
      set: "Do bác sĩ mắt của bạn chỉ định",
      dose: "1 giọt · mắt phải · mỗi tối trước khi ngủ",
      time: "Giờ nhắc",
      add: "Thêm lời nhắc hằng ngày vào lịch của tôi",
      added: "Tệp lịch đã sẵn sàng. Mở tệp để thêm lời nhắc.",
      failed: "Không thể lưu tệp lịch ở đây.",
      tonight: "Thuốc tối nay",
      done: "Đã nhỏ ✓",
      mark: "Đánh dấu đã nhỏ",
      week: "7 tối gần nhất",
      safety: "Dùng thuốc đúng như bác sĩ kê. Không tự ngừng hoặc thay đổi thuốc khi chưa hỏi bác sĩ mắt của bạn.",
      event: "Nhỏ mắt: 1 giọt, mắt phải",
      days: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
    },
  },
  zh: {
    quiz: {
      head: "快速自测",
      intro: "三个简单问题。在查看结果之前回答一次，之后再回答一次。这能让您和您的眼科医生了解这次就诊帮助解释了哪些内容。",
      start: "开始自测",
      again: "再做一次",
      before: "查看之前",
      after: "查看之后",
      of: (n) => `第 ${n} 题，共 3 题`,
      next: "下一题",
      finish: "查看结果",
      doneBefore: (s) => `您答对了 ${s} 题（共 3 题）。现在请查看下方的结果，然后回来再做一次自测。`,
      result: (b, a) => `之前：${b}/3 · 之后：${a}/3`,
      correct: "回答正确。",
      notQuite: "不太对。",
      reset: "重新开始",
      privacy: "在本演示中，您的答案只保存在此设备上。",
      questions: [
        {
          q: "视神经的作用是什么？",
          options: ["把信号从眼睛传到大脑", "产生眼泪，保持眼睛湿润", "改变眼睛的颜色"],
          answer: 0,
          why: "视神经就像一根由约120万条纤维组成的电缆，把眼睛看到的东西传到大脑。",
        },
        {
          q: "为什么您的计划中包括每晚使用眼药水？",
          options: ["降低眼压，保护视神经", "恢复已经丧失的视力", "治疗眼睛干痒"],
          answer: 0,
          why: "眼药水可以降低眼压，帮助保护剩下的神经纤维。它不能恢复已丧失的视力，所以每晚坚持使用很重要。",
        },
        {
          q: "最常见的青光眼通常会怎样影响视力？",
          options: ["慢慢地从视野边缘开始，通常不痛", "突然发生，伴有剧烈眼痛", "只会让看近处的字变模糊"],
          answer: 0,
          why: "它通常从视野边缘开始，而且不痛，所以即使感觉良好也要定期检查。",
        },
      ],
    },
    rem: {
      head: "您的用药时间",
      set: "由您的眼科医生设定",
      dose: "1滴 · 右眼 · 每晚睡前",
      time: "提醒时间",
      add: "在我的日历中添加每日提醒",
      added: "日历文件已准备好。打开它即可添加提醒。",
      failed: "无法在此保存日历文件。",
      tonight: "今晚的眼药水",
      done: "已完成 ✓",
      mark: "标记为已完成",
      week: "最近7晚",
      safety: "请严格按照处方使用眼药水。未经与眼科医生沟通，请勿停药或更改用法。",
      event: "滴眼药水：右眼1滴",
      days: ["日", "一", "二", "三", "四", "五", "六"],
    },
  },
  tl: {
    quiz: {
      head: "Mabilis na pagsusulit",
      intro: "Tatlong maikling tanong. Sagutin bago mo tingnan ang iyong mga resulta at muli pagkatapos. Ipinapakita nito sa iyo at sa iyong optometrist kung ano ang naipaliwanag ng pagbisita.",
      start: "Simulan ang pagsusulit",
      again: "Ulitin",
      before: "Bago tumingin",
      after: "Pagkatapos tumingin",
      of: (n) => `Tanong ${n} sa 3`,
      next: "Susunod",
      finish: "Tingnan ang resulta",
      doneBefore: (s) => `Nakakuha ka ng ${s} sa 3. Tingnan ngayon ang iyong mga resulta sa ibaba, pagkatapos ay bumalik at ulitin ang pagsusulit.`,
      result: (b, a) => `Bago: ${b} sa 3 · Pagkatapos: ${a} sa 3`,
      correct: "Tama.",
      notQuite: "Hindi pa tama.",
      reset: "Magsimula muli",
      privacy: "Sa demong ito, nananatili sa device na ito ang iyong mga sagot.",
      questions: [
        {
          q: "Ano ang ginagawa ng optic nerve?",
          options: ["Nagdadala ng signal mula sa mata papunta sa utak", "Gumagawa ng luha para manatiling basa ang mata", "Nagpapalit ng kulay ng mata"],
          answer: 0,
          why: "Ang optic nerve ay parang kable ng humigit-kumulang 1.2 milyong hibla na nagdadala ng nakikita ng mata papunta sa utak.",
        },
        {
          q: "Bakit may patak sa mata gabi-gabi sa iyong plano?",
          options: ["Para pababain ang presyon sa mata at protektahan ang optic nerve", "Para maibalik ang paningin na nawala na", "Para gamutin ang tuyo at makating mata"],
          answer: 0,
          why: "Pinabababa ng patak ang presyon sa mata para maprotektahan ang natitirang mga hibla ng nerbiyo. Hindi nito naibabalik ang nawalang paningin, kaya mahalagang gamitin ito gabi-gabi.",
        },
        {
          q: "Paano kadalasang binabago ng pinakakaraniwang uri ng glaucoma ang paningin?",
          options: ["Dahan-dahan, nagsisimula sa gilid, kadalasang walang sakit", "Biglaan, may matinding sakit sa mata", "Pinalalabo lang ang pagbabasa nang malapitan"],
          answer: 0,
          why: "Kadalasan itong nagsisimula sa gilid ng paningin at walang sakit, kaya mahalaga ang regular na pagpapatingin kahit maayos ang pakiramdam.",
        },
      ],
    },
    rem: {
      head: "Iskedyul ng iyong patak",
      set: "Itinakda ng iyong optometrist",
      dose: "1 patak · kanang mata · gabi-gabi bago matulog",
      time: "Oras ng paalala",
      add: "Magdagdag ng araw-araw na paalala sa aking kalendaryo",
      added: "Handa na ang file ng kalendaryo. Buksan ito para idagdag ang paalala.",
      failed: "Hindi ma-save dito ang file ng kalendaryo.",
      tonight: "Patak ngayong gabi",
      done: "Tapos na ✓",
      mark: "Markahang tapos",
      week: "Huling 7 gabi",
      safety: "Gamitin ang iyong patak ayon sa reseta. Huwag itong ihinto o baguhin nang hindi kinakausap ang iyong optometrist.",
      event: "Patak sa mata: 1 patak, kanang mata",
      days: ["Lin", "Lun", "Mar", "Miy", "Huw", "Biy", "Sab"],
    },
  },
};

/* ---------- small persisted store (falls back to memory when storage is blocked) ---------- */

function makeStore<T>(key: string, initial: T) {
  let value: T = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw) value = { ...initial, ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(patch: Partial<T>) {
      value = { ...value, ...patch };
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* keep in memory */
      }
      subs.forEach((f) => f());
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => subs.delete(f);
    },
  };
}

export interface QuizResult {
  before: number | null;
  after: number | null;
}
const quizStore = makeStore<QuizResult>("apx-quiz", { before: null, after: null });
export const setQuiz = (p: Partial<QuizResult>) => quizStore.set(p);
export const useQuiz = () => useSyncExternalStore(quizStore.subscribe, quizStore.get, quizStore.get);

export interface DropLog {
  time: string;
  /** the patient saved a calendar reminder */
  calendar: boolean;
  /** ISO dates (YYYY-MM-DD) the patient marked the drop as done */
  done: string[];
}
const dropStore = makeStore<DropLog>("apx-drops", { time: "21:30", calendar: false, done: [] });
export const setDrops = (p: Partial<DropLog>) => dropStore.set(p);
export const useDrops = () => useSyncExternalStore(dropStore.subscribe, dropStore.get, dropStore.get);

export function isoDay(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A daily repeating calendar event (iCalendar), starting today at the chosen time. */
export function reminderIcs(title: string, time: string, note: string) {
  const [h, m] = time.split(":").map((x) => Number(x) || 0);
  const d = new Date();
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ymd = isoDay(d).replace(/-/g, "");
  const hm = `${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}00`;
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Apocritix//Drop reminder//EN",
    "BEGIN:VEVENT",
    `UID:apx-drop-${ymd}-${hm}@apocritix.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${ymd}T${hm}`,
    "DURATION:PT5M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(note)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(title)}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Offers a file to the viewer: the claude.ai "downloads" capability when present, otherwise a normal download. */
export async function saveFile(filename: string, data: string, type: string): Promise<boolean> {
  const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  if (c?.use) {
    try {
      const dl = (await c.use("downloads")) as { save: (f: { filename: string; data: string }) => Promise<unknown> } | null;
      if (dl) {
        await dl.save({ filename, data });
        return true;
      }
    } catch {
      return false;
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}
