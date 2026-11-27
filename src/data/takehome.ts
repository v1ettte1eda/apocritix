/**
 * Patient take-home text in English, Spanish, Vietnamese, Chinese (Simplified) and Tagalog.
 * The translations are demo drafts and must be reviewed by a qualified medical translator before real use.
 */
export type Lang = "en" | "es" | "vi" | "zh" | "tl";

/** Languages offered for the take-home: button label, html lang, speech voice. */
export const LANGS: { id: Lang; label: string; html: string; voice: string }[] = [
  { id: "en", label: "English", html: "en", voice: "en-US" },
  { id: "es", label: "Español", html: "es", voice: "es-US" },
  { id: "vi", label: "Tiếng Việt", html: "vi", voice: "vi-VN" },
  { id: "zh", label: "中文", html: "zh-Hans", voice: "zh-CN" },
  { id: "tl", label: "Tagalog", html: "fil", voice: "fil-PH" },
];

export const TH = {
  en: {
    title: "Your eye visit, Nov 2, 2026",
    from: "From your optometrist",
    brief: "In brief",
    plain:
      "Your optometrist found early signs that the optic nerve in your right eye is being damaged, most likely related to pressure. Caught at this stage, treatment can usually slow or prevent further vision loss.",
    planH: "Your plan",
    plan: [
      "Start one pressure-lowering eye drop at bedtime in the right eye.",
      "Pressure check in 6–8 weeks to see how well the drop is working.",
      "Repeat OCT scan and visual field test in 4–6 months.",
    ],
    next: "Next visit",
    nextDate: "Jan 4, 2027",
    explore: "Explore your results",
    open: "Open →",
    items: {
      summary: ["Visit summary", "Assessment, plan and next visit in plain language"],
      disc: ["Your optic disc in 3D", "The reference eye with the recorded cup ratio"],
      glaucoma: ["What glaucoma does", "Optic nerve changes and side-by-side vision"],
      whatif: ["Why treatment matters", "Treatment followed vs. missed, illustrative"],
      ask: ["Ask about your eye", "Answers from reviewed content only"],
    } as Record<string, [string, string]>,
    fine: "Questions or problems with your drops? Call the office. Sudden vision loss or severe eye pain: get care right away.",
    listen: "Listen",
    stop: "Stop",
    draft: "",
  },
  es: {
    title: "Su consulta de los ojos, 2 de noviembre de 2026",
    from: "De su optometrista",
    brief: "En resumen",
    plain:
      "Su optometrista encontró señales tempranas de daño en el nervio óptico de su ojo derecho, muy probablemente relacionado con la presión. Detectado en esta etapa, el tratamiento por lo general puede frenar o prevenir más pérdida de visión.",
    planH: "Su plan",
    plan: [
      "Empiece una gota para bajar la presión en el ojo derecho, a la hora de dormir.",
      "Revisión de la presión en 6 a 8 semanas para ver qué tan bien funciona la gota.",
      "Repetir el escaneo OCT y el examen del campo visual en 4 a 6 meses.",
    ],
    next: "Próxima cita",
    nextDate: "4 de enero de 2027",
    explore: "Explore sus resultados",
    open: "Abrir →",
    items: {
      summary: ["Resumen de la visita", "Evaluación, plan y próxima cita en palabras sencillas"],
      disc: ["Su disco óptico en 3D", "El ojo de referencia con la medida de la copa registrada"],
      glaucoma: ["Lo que hace el glaucoma", "Cambios en el nervio óptico y comparación de la visión"],
      whatif: ["Por qué importa el tratamiento", "Tratamiento seguido o no seguido, ilustrativo"],
      ask: ["Pregunte sobre su ojo", "Respuestas solo de contenido revisado"],
    } as Record<string, [string, string]>,
    fine: "¿Preguntas o problemas con sus gotas? Llame al consultorio. Pérdida repentina de la visión o dolor fuerte en el ojo: busque atención de inmediato.",
    listen: "Escuchar",
    stop: "Detener",
    draft: "Traducción de demostración: debe revisarla un traductor médico. Las demás pantallas están en inglés por ahora.",
  },

  vi: {
    title: "Lần khám mắt của bạn, ngày 2 tháng 11 năm 2026",
    from: "Từ bác sĩ mắt của bạn",
    brief: "Tóm tắt",
    plain:
      "Bác sĩ mắt của bạn phát hiện dấu hiệu sớm cho thấy dây thần kinh thị giác ở mắt phải đang bị tổn thương, nhiều khả năng liên quan đến áp lực trong mắt. Phát hiện ở giai đoạn này, việc điều trị thường có thể làm chậm hoặc ngăn ngừa mất thị lực thêm.",
    planH: "Kế hoạch của bạn",
    plan: [
      "Bắt đầu dùng một loại thuốc nhỏ mắt hạ áp lực, nhỏ vào mắt phải trước khi đi ngủ.",
      "Kiểm tra áp lực mắt sau 6–8 tuần để xem thuốc có hiệu quả không.",
      "Chụp OCT và đo thị trường lại sau 4–6 tháng.",
    ],
    next: "Lần khám tới",
    nextDate: "Ngày 4 tháng 1 năm 2027",
    explore: "Xem kết quả của bạn",
    open: "Mở →",
    items: {
      summary: ["Tóm tắt lần khám", "Đánh giá, kế hoạch và lần khám tới bằng lời dễ hiểu"],
      disc: ["Đĩa thị giác của bạn ở dạng 3D", "Mắt mẫu với tỷ lệ lõm đĩa đã ghi nhận"],
      glaucoma: ["Bệnh tăng nhãn áp ảnh hưởng thế nào", "Thay đổi ở dây thần kinh thị giác và so sánh tầm nhìn"],
      whatif: ["Vì sao điều trị quan trọng", "Dùng thuốc đều và bỏ thuốc, chỉ để minh họa"],
      ask: ["Hỏi về mắt của bạn", "Câu trả lời chỉ từ nội dung đã được kiểm duyệt"],
    } as Record<string, [string, string]>,
    fine: "Có câu hỏi hoặc vấn đề với thuốc nhỏ mắt? Hãy gọi cho phòng khám. Mất thị lực đột ngột hoặc đau mắt dữ dội: hãy đi khám ngay.",
    listen: "Nghe",
    stop: "Dừng",
    draft: "Bản dịch minh họa: cần được biên dịch viên y khoa kiểm tra. Các màn hình khác hiện vẫn bằng tiếng Anh.",
  },
  zh: {
    title: "您的眼科就诊记录，2026年11月2日",
    from: "来自您的眼科医生",
    brief: "简要说明",
    plain:
      "您的眼科医生发现，您右眼的视神经出现了早期受损的迹象，很可能与眼压有关。在这个阶段发现，治疗通常可以减缓或防止视力进一步丧失。",
    planH: "您的计划",
    plan: ["开始使用一种降眼压的眼药水，每晚睡前滴在右眼。", "6–8周后复查眼压，看看眼药水的效果。", "4–6个月后复查OCT扫描和视野检查。"],
    next: "下次就诊",
    nextDate: "2027年1月4日",
    explore: "查看您的结果",
    open: "打开 →",
    items: {
      summary: ["就诊摘要", "用通俗的语言说明评估、计划和下次就诊"],
      disc: ["您的视盘3D模型", "参考眼模型，显示记录的杯盘比"],
      glaucoma: ["青光眼会造成什么影响", "视神经的变化和视力对比"],
      whatif: ["为什么坚持治疗很重要", "坚持用药与漏用药的对比，仅作示意"],
      ask: ["询问有关您眼睛的问题", "仅根据经过审核的内容回答"],
    } as Record<string, [string, string]>,
    fine: "对眼药水有疑问或不适？请致电诊所。如果突然视力丧失或眼睛剧痛：请立即就医。",
    listen: "朗读",
    stop: "停止",
    draft: "演示翻译：需经专业医学翻译审核。其他页面目前仍为英文。",
  },
  tl: {
    title: "Ang iyong pagpapatingin sa mata, Nob 2, 2026",
    from: "Mula sa iyong optometrist",
    brief: "Sa madaling salita",
    plain:
      "Nakakita ang iyong optometrist ng maagang palatandaan na napipinsala ang optic nerve ng iyong kanang mata, malamang dahil sa presyon sa loob ng mata. Kapag natuklasan sa yugtong ito, kadalasang napapabagal o napipigilan ng gamutan ang karagdagang pagkawala ng paningin.",
    planH: "Ang iyong plano",
    plan: [
      "Magsimula ng isang patak sa mata na nagpapababa ng presyon, sa kanang mata bago matulog.",
      "Pagsusuri ng presyon pagkalipas ng 6–8 linggo para makita kung gaano kahusay gumagana ang patak.",
      "Ulitin ang OCT scan at visual field test pagkalipas ng 4–6 na buwan.",
    ],
    next: "Susunod na pagbisita",
    nextDate: "Ene 4, 2027",
    explore: "Tingnan ang iyong mga resulta",
    open: "Buksan →",
    items: {
      summary: ["Buod ng pagbisita", "Pagsusuri, plano at susunod na pagbisita sa simpleng salita"],
      disc: ["Ang iyong optic disc sa 3D", "Ang modelong mata na may naitalang cup ratio"],
      glaucoma: ["Ano ang ginagawa ng glaucoma", "Mga pagbabago sa optic nerve at paghahambing ng paningin"],
      whatif: ["Bakit mahalaga ang gamutan", "Sinunod o hindi sinunod ang gamutan, halimbawa lamang"],
      ask: ["Magtanong tungkol sa iyong mata", "Mga sagot mula lamang sa nasuring nilalaman"],
    } as Record<string, [string, string]>,
    fine: "May tanong o problema sa iyong patak? Tumawag sa klinika. Biglang pagkawala ng paningin o matinding sakit sa mata: magpatingin agad.",
    listen: "Pakinggan",
    stop: "Ihinto",
    draft: "Demo na salin: kailangang suriin ng isang medical translator. Nasa Ingles pa ang ibang mga screen.",
  },
};

/** Everything the "Listen" button reads, in order. */
export function speechFor(lang: Lang, note: string) {
  const t = TH[lang];
  return [t.title, note ? `${t.from}: ${note}` : "", `${t.brief}. ${t.plain}`, `${t.planH}. ${t.plan.join(" ")}`, `${t.next}: ${t.nextDate}.`, t.fine]
    .filter(Boolean)
    .join("\n\n");
}
