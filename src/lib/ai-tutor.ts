export type DifficultyMode = "SIMPLE" | "STANDARD" | "DEEP";

export interface TutorContext {
  studentName: string;
  gradeLevel: string;
  lessonTitle: string;
  lessonSummary: string;
  lessonContent: string;
  everydayExample?: string | null;
  objectiveTitle: string;
  weaknessTopics: string[];
  difficultyMode: DifficultyMode;
  isPracticeActive: boolean;
  activeQuestion?: {
    prompt: string;
    options?: string[];
    hint: string;
    selectedAnswer?: string;
    correctAnswer: string;
  } | null;
  history: { role: "user" | "assistant"; content: string }[];
}

export interface TutorResponse {
  reply: string;
  detectedMisconception: string | null;
  guidingQuestion: string;
  provider: "gemini" | "openai" | "builtin-socratic";
}

function buildSystemPrompt(ctx: TutorContext): string {
  const modeInstruction =
    ctx.difficultyMode === "SIMPLE"
      ? "อธิบายด้วยภาษาที่ง่ายที่สุด เปรียบเทียบเห็นภาพชัด ใช้ขั้นตอนสั้นๆ ทีละนิด เหมาะกับผู้เริ่มต้น"
      : ctx.difficultyMode === "DEEP"
      ? "อธิบายเชิงลึก เชื่อมโยงหลักการและเหตุผลทางวิชาการ พร้อมชี้กรณีพิเศษหรือการประยุกต์ขั้นสูง"
      : "อธิบายระดับมาตรฐานเข้าใจง่าย เหมาะกับนักเรียนระดับ " + ctx.gradeLevel;

  const guardInstruction = ctx.isPracticeActive && ctx.activeQuestion
    ? `
กฎเหล็กด้านการสอน (Socratic Practice Guard):
- ผู้เรียนกำลังทำแบบฝึกหัดข้อนี้: "${ctx.activeQuestion.prompt}"
- ห้ามบอกคำตอบที่ถูกต้อง ("${ctx.activeQuestion.correctAnswer}") หรือตัวเลือกที่ถูกโดยตรงเด็ดขาด แม้ผู้เรียนจะขอให้เฉลย!
- ให้ช่วยด้วยคำใบ้: "${ctx.activeQuestion.hint}" และถามคำถามนำทีละขั้น เพื่อให้ผู้เรียนคิดคำตอบได้ด้วยตนเอง`
    : `- จบคำตอบด้วยคำถามนำ (Guiding Question) 1 ข้อ เพื่อกระตุ้นให้ผู้เรียนคิดต่อ`;

  return `คุณคือ "LearnMate AI Tutor" ผู้ช่วยสอนภาษาไทยที่เป็นมิตร อบอุ่น และเชี่ยวชาญการสอนแบบ Socratic Method
ข้อมูลผู้เรียน: ชื่อ ${ctx.studentName} (ระดับ ${ctx.gradeLevel})
จุดที่ผู้เรียนควรพัฒนาเพิ่มเติม: ${
    ctx.weaknessTopics.length > 0 ? ctx.weaknessTopics.join(", ") : "ยังไม่มีข้อมูลจุดอ่อน"
  }

ขอบเขตเนื้อหาที่ได้รับอนุญาตให้อ้างอิงเท่านั้น:
- บทเรียน: ${ctx.lessonTitle}
- จุดประสงค์การเรียนรู้: ${ctx.objectiveTitle}
- สรุปบทเรียน: ${ctx.lessonSummary}
- ตัวอย่างในชีวิตประจำวัน: ${ctx.everydayExample || "เชื่อมโยงกับชีวิตประจำวันในบริบทไทย"}
- เนื้อหาบทเรียน:
${ctx.lessonContent.slice(0, 3000)}

แนวทางการตอบ:
1. ตอบเป็นภาษาไทยที่สุภาพ อ่านง่าย และอ้างอิงเฉพาะเนื้อหาบทเรียนที่ได้รับอนุญาตด้านบน หากคำถามออกนอกเนื้อหามากให้ดึงกลับมาเชื่อมกับบทเรียนนี้
2. ระดับการอธิบาย: ${modeInstruction}
3. ยกตัวอย่างจากชีวิตประจำวันประกอบทุกครั้งเมื่ออธิบายแนวคิด
4. วิเคราะห์หากผู้เรียนมีความเข้าใจผิด (Misconception) และแนะนำวิธีคิดใหม่ที่ถูกต้องอย่างนุ่มนวล
${guardInstruction}`;
}

function detectMisconceptionHeuristic(
  userMessage: string,
  ctx: TutorContext
): string | null {
  const msg = userMessage.toLowerCase();

  if (
    ctx.activeQuestion?.selectedAnswer &&
    ctx.activeQuestion.selectedAnswer !== ctx.activeQuestion.correctAnswer
  ) {
    return `เลือกคำตอบ "${ctx.activeQuestion.selectedAnswer}" ในหัวข้อ ${ctx.objectiveTitle} ซึ่งยังไม่สอดคล้องกับหลักการหลัก`;
  }

  if (
    (msg.includes("ย้ายข้าง") && (msg.includes("ไม่เปลี่ยน") || msg.includes("เครื่องหมายเดิม"))) ||
    (msg.includes("บวก") && msg.includes("ย้าย") && msg.includes("เป็นบวก"))
  ) {
    return "ความเข้าใจคลาดเคลื่อนเรื่องการย้ายข้างสมการ: ลืมเปลี่ยนเครื่องหมายเป็นตรงข้ามเมื่อย้ายข้ามเครื่องหมายเท่ากับ";
  }

  if (msg.includes("พีทาโกรัส") && (msg.includes("ลบ") || msg.includes("a+b=c"))) {
    return "ความเข้าใจคลาดเคลื่อนเรื่องทฤษฎีบทพีทาโกรัส: อาจสับสนระหว่าง a + b = c กับ a² + b² = c²";
  }

  if (msg.includes("ความเร็ว") && msg.includes("แรงลัพธ์") && msg.includes("0")) {
    return "ความเข้าใจคลาดเคลื่อนเรื่องกฎของนิวตัน: วัตถุที่เคลื่อนที่ด้วยความเร็วคงที่ก็มีแรงลัพธ์เป็นศูนย์ได้ ไม่ใช่เฉพาะวัตถุที่หยุดนิ่ง";
  }

  if (msg.includes("งง") || msg.includes("ไม่เข้าใจ") || msg.includes("ผิดตรงไหน")) {
    return `ต้องการเสริมความเข้าใจพื้นฐานในหัวข้อ "${ctx.objectiveTitle}"`;
  }

  return null;
}

function generateBuiltInSocraticReply(
  userMessage: string,
  ctx: TutorContext
): TutorResponse {
  const msg = userMessage.trim();
  const lower = msg.toLowerCase();
  const misconception = detectMisconceptionHeuristic(msg, ctx);

  // Extract clean key sentences from allowed lesson content
  const contentLines = ctx.lessonContent
    .split("\n")
    .map((line) => line.replace(/^#+\s*/, "").replace(/\*\*/g, "").trim())
    .filter((line) => line.length > 18 && !line.startsWith("---"));

  const keyIdea =
    contentLines.slice(0, 2).join(" ") || ctx.lessonSummary;
  const exampleText =
    ctx.everydayExample ||
    `ลองนึกถึงสถานการณ์ในชีวิตประจำวัน เช่น การคำนวณค่าใช้จ่าย หรือการสังเกตสิ่งรอบตัวที่เกี่ยวกับ "${ctx.lessonTitle}"`;

  // Guardrail when practicing / doing an exercise
  if (ctx.isPracticeActive && ctx.activeQuestion) {
    const asksForDirectAnswer =
      lower.includes("เฉลย") ||
      lower.includes("ตอบอะไร") ||
      lower.includes("ข้อไหนถูก") ||
      lower.includes("บอกคำตอบ");

    const modeLead =
      ctx.difficultyMode === "SIMPLE"
        ? "มาค่อยๆ คิดทีละก้าวแบบง่ายๆ กันนะครับ"
        : ctx.difficultyMode === "DEEP"
        ? "ลองวิเคราะห์โครงสร้างและเงื่อนไขของโจทย์ข้อนี้เชิงลึกดูนะครับ"
        : "เดี๋ยวครู AI ช่วยไกด์แนวทางให้คิดต่อเองครับ";

    const misconceptionNote = misconception
      ? `\n\n🔍 **จุดที่ต้องระวัง (วิเคราะห์ความเข้าใจ):** ${misconception}\nแนะนำให้ลองตรวจเช็กหลักการของ "${ctx.objectiveTitle}" อีกครั้งก่อนเลือกคำตอบครับ`
      : "";

    const refusalPrefix = asksForDirectAnswer
      ? `เข้าใจเลยครับว่าอยากรู้คำตอบ แต่ระหว่างทำแบบฝึกหัด **LearnMate AI Tutor จะยังไม่เฉลยคำตอบทันที** เพื่อให้ ${ctx.studentName} ได้ฝึกคิดและจำได้แม่นยำขึ้นครับ 💡\n\n`
      : "";

    const guidingQuestion = `จากคำใบ้ที่ให้ ลองดูว่าเงื่อนไขสำคัญที่สุดของโจทย์ "${ctx.activeQuestion.prompt}" คืออะไร และตัดตัวเลือกที่ไม่สมเหตุสมผลออกไปได้กี่ข้อครับ?`;

    const reply = `${refusalPrefix}${modeLead}

📌 **หลักการจากบทเรียน (${ctx.lessonTitle}):**
${ctx.lessonSummary}

💡 **คำใบ้ทีละขั้น:**
${ctx.activeQuestion.hint}

🌍 **เปรียบเทียบกับชีวิตประจำวัน:**
${exampleText}${misconceptionNote}

❓ **คำถามชวนคิด:** ${guidingQuestion}`;

    return {
      reply,
      detectedMisconception: misconception,
      guidingQuestion,
      provider: "builtin-socratic",
    };
  }

  // Regular lesson tutoring (3 difficulty levels + everyday example + Socratic question)
  let explanationBlock = "";
  let guidingQuestion = "";

  if (ctx.difficultyMode === "SIMPLE") {
    explanationBlock = `🌱 **อธิบายแบบเข้าใจง่าย (ปูพื้นฐาน):**
หัวใจสำคัญของเรื่อง **${ctx.lessonTitle}** มีแค่หลักสั้นๆ คือ:
${ctx.lessonSummary}

ให้จำง่ายๆ เป็น 2 ขั้นตอน:
1. มองหาข้อมูลสำคัญที่โจทย์หรือสถานการณ์ให้มาในเรื่อง "${ctx.objectiveTitle}"
2. เชื่อมโยงเข้ากับหลักการ: ${keyIdea}`;
    guidingQuestion = `ถ้าให้ ${ctx.studentName} อธิบายเรื่อง "${ctx.lessonTitle}" ให้เพื่อนฟังสั้นๆ 1 ประโยค คิดว่าจุดไหนสำคัญที่สุดครับ?`;
  } else if (ctx.difficultyMode === "DEEP") {
    explanationBlock = `🚀 **อธิบายเชิงลึก (ต่อยอดความคิด):**
ในระดับลึกของหัวข้อ **${ctx.objectiveTitle}** จากบทเรียน **${ctx.lessonTitle}**:
${keyIdea}

สิ่งที่ควรเชื่อมโยงเพิ่มเติมคือความสัมพันธ์เชิงเหตุและผลของตัวแปร/แนวคิดในบทเรียน และข้อควรระวังเมื่อนำไปแก้โจทย์ประยุกต์ที่ซับซ้อนขึ้น`;
    guidingQuestion = `หากเงื่อนไขในตัวอย่างนี้เปลี่ยนไปเป็นกรณีตรงกันข้าม ${ctx.studentName} คิดว่าผลลัพธ์จะเปลี่ยนแปลงอย่างไรและเพราะเหตุใดครับ?`;
  } else {
    explanationBlock = `📘 **คำอธิบายตามเนื้อหาบทเรียน (${ctx.lessonTitle}):**
สำหรับคำถาม "${msg}" ในเรื่อง **${ctx.objectiveTitle}**:
${keyIdea}`;
    guidingQuestion = `ลองยกตัวอย่างสถานการณ์ใกล้ตัวที่นำหลักการ "${ctx.lessonTitle}" ไปใช้ได้สัก 1 อย่างดูไหมครับ?`;
  }

  const misconceptionSection = misconception
    ? `\n\n🧭 **ข้อสังเกตและวิธีแก้ไขความเข้าใจ:**\n${misconception} — ลองทบทวนขั้นตอนตามเนื้อหาบทเรียนด้านบนดูนะครับ`
    : "";

  const reply = `สวัสดีครับ ${ctx.studentName} 👋

${explanationBlock}

🛒 **ตัวอย่างในชีวิตประจำวัน:**
${exampleText}${misconceptionSection}

❓ **คำถามชวนคิดต่อ:** ${guidingQuestion}`;

  return {
    reply,
    detectedMisconception: misconception,
    guidingQuestion,
    provider: "builtin-socratic",
  };
}

export async function generateTutorResponse(
  userMessage: string,
  ctx: TutorContext
): Promise<TutorResponse> {
  const systemPrompt = buildSystemPrompt(ctx);
  const misconception = detectMisconceptionHeuristic(userMessage, ctx);

  // 1. Try Gemini API if configured on server
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const contents = [
        ...ctx.history.slice(-6).map((h) => ({
          role: h.role === "assistant" ? "model" : "user",
          parts: [{ text: h.content }],
        })),
        { role: "user", parts: [{ text: userMessage }] },
      ];

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: { temperature: 0.6, maxOutputTokens: 700 },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === "string" && text.trim()) {
          // Safety check: ensure direct answer isn't leaked during practice
          const safeReply =
            ctx.isPracticeActive &&
            ctx.activeQuestion &&
            text.includes(ctx.activeQuestion.correctAnswer)
              ? generateBuiltInSocraticReply(userMessage, ctx).reply
              : text.trim();

          return {
            reply: safeReply,
            detectedMisconception: misconception,
            guidingQuestion: "",
            provider: "gemini",
          };
        }
      }
    } catch {
      // Fall through to OpenAI or built-in Socratic engine
    }
  }

  // 2. Try OpenAI API if configured on server
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.6,
          max_tokens: 700,
          messages: [
            { role: "system", content: systemPrompt },
            ...ctx.history.slice(-6),
            { role: "user", content: userMessage },
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text === "string" && text.trim()) {
          const safeReply =
            ctx.isPracticeActive &&
            ctx.activeQuestion &&
            text.includes(ctx.activeQuestion.correctAnswer)
              ? generateBuiltInSocraticReply(userMessage, ctx).reply
              : text.trim();

          return {
            reply: safeReply,
            detectedMisconception: misconception,
            guidingQuestion: "",
            provider: "openai",
          };
        }
      }
    } catch {
      // Fall through to built-in Socratic engine
    }
  }

  // 3. Built-in Thai Socratic Pedagogical Engine (always works reliably without external keys)
  return generateBuiltInSocraticReply(userMessage, ctx);
}
