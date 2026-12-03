import crypto from "crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("🌱 Seeding LearnMate database...");

  // Clean existing records in safe dependency order
  await prisma.userAchievement.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.recommendation.deleteMany();
  await prisma.aIConversation.deleteMany();
  await prisma.learningProgress.deleteMany();
  await prisma.quizAttempt.deleteMany();
  await prisma.question.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.learningObjective.deleteMany();
  await prisma.course.deleteMany();
  await prisma.learningProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();

  // 1. Roles
  const [studentRole, teacherRole, adminRole] = await Promise.all([
    prisma.role.create({
      data: { name: "STUDENT", description: "ผู้เรียนในระบบ LearnMate" },
    }),
    prisma.role.create({
      data: { name: "TEACHER", description: "ผู้สอนและผู้สร้างบทเรียน" },
    }),
    prisma.role.create({
      data: { name: "ADMIN", description: "ผู้ดูแลระบบและจัดการสิทธิ์" },
    }),
  ]);

  const demoPassword = hashPassword("LearnMate123!");

  // 2. Users
  const adminUser = await prisma.user.create({
    data: {
      email: "admin@learnmate.th",
      passwordHash: demoPassword,
      fullName: "ดร.กิตติพงศ์ ดูแลระบบ",
      gradeLevel: "ทุกช่วงชั้น",
      avatarColor: "#0F172A",
      roleId: adminRole.id,
    },
  });

  const teacherUser = await prisma.user.create({
    data: {
      email: "teacher@learnmate.th",
      passwordHash: demoPassword,
      fullName: "ครูแพรวา ศิริวัฒน์",
      gradeLevel: "ม.2",
      avatarColor: "#059669",
      roleId: teacherRole.id,
    },
  });

  const student1 = await prisma.user.create({
    data: {
      email: "student@learnmate.th",
      passwordHash: demoPassword,
      fullName: "น้องต้นกล้า วิทยา",
      gradeLevel: "ม.2",
      avatarColor: "#4F46E5",
      roleId: studentRole.id,
    },
  });

  const student2 = await prisma.user.create({
    data: {
      email: "student2@learnmate.th",
      passwordHash: demoPassword,
      fullName: "น้องใบเฟิร์น สุขใจ",
      gradeLevel: "ม.2",
      avatarColor: "#EC4899",
      roleId: studentRole.id,
    },
  });

  // 3. Achievements
  const achievements = await Promise.all([
    prisma.achievement.create({
      data: {
        code: "FIRST_DIAGNOSTIC",
        title: "นักสำรวจความรู้",
        description: "ทำแบบทดสอบวัดพื้นฐาน (Diagnostic Test) สำเร็จครั้งแรก",
        icon: "Compass",
        xpReward: 100,
      },
    }),
    prisma.achievement.create({
      data: {
        code: "FIRST_LESSON",
        title: "ก้าวแรกสู่ความสำเร็จ",
        description: "เรียนจบและผ่านแบบทดสอบหลังเรียนบทแรก",
        icon: "Award",
        xpReward: 120,
      },
    }),
    prisma.achievement.create({
      data: {
        code: "SOCRATIC_THINKER",
        title: "นักคิดช่างถาม",
        description: "เรียนรู้และแลกเปลี่ยนความคิดร่วมกับ AI Tutor",
        icon: "Sparkles",
        xpReward: 80,
      },
    }),
    prisma.achievement.create({
      data: {
        code: "GROWTH_MASTER",
        title: "พัฒนาการก้าวกระโดด",
        description: "คะแนน Post-Test สูงกว่า Pre-Test อย่างน้อย 20%",
        icon: "TrendingUp",
        xpReward: 150,
      },
    }),
    prisma.achievement.create({
      data: {
        code: "CHALLENGE_ACCEPTED",
        title: "ผู้พิชิตโจทย์ท้าทาย",
        description: "ผ่านแบบฝึกหัดหรือบทเรียนระดับความยากสูง",
        icon: "Trophy",
        xpReward: 200,
      },
    }),
  ]);

  // 4. Course 1: Math M.2
  const mathCourse = await prisma.course.create({
    data: {
      title: "คณิตศาสตร์ ม.2: สมการเชิงเส้นและทฤษฎีบทพีทาโกรัส",
      slug: "math-m2-algebra-pythagoras",
      description:
        "เรียนรู้การแก้สมการเชิงเส้นตัวแปรเดียว อัตราส่วนในชีวิตจริง และทฤษฎีบทพีทาโกรัส พร้อมแบบฝึกหัดปรับระดับความยากอัตโนมัติ",
      subject: "คณิตศาสตร์",
      gradeLevel: "ม.2",
      thumbnailUrl: "/images/lessons/math-equation.svg",
      accentColor: "#4F46E5",
      creatorId: teacherUser.id,
    },
  });

  const [mathObjRatio, mathObjLinear, mathObjPytha] = await Promise.all([
    prisma.learningObjective.create({
      data: {
        courseId: mathCourse.id,
        code: "MATH-2.1",
        title: "อัตราส่วน สัดส่วน และร้อยละ",
        description: "แก้โจทย์ปัญหาอัตราส่วนและร้อยละในชีวิตประจำวันได้ถูกต้อง",
      },
    }),
    prisma.learningObjective.create({
      data: {
        courseId: mathCourse.id,
        code: "MATH-2.2",
        title: "สมการเชิงเส้นตัวแปรเดียว",
        description: "จัดรูปและแก้สมการเชิงเส้นตัวแปรเดียวพร้อมตรวจคำตอบได้",
      },
    }),
    prisma.learningObjective.create({
      data: {
        courseId: mathCourse.id,
        code: "MATH-2.3",
        title: "ทฤษฎีบทพีทาโกรัส",
        description: "หาความยาวด้านของรูปสามเหลี่ยมมุมฉากและประยุกต์ใช้ในโจทย์ปัญหา",
      },
    }),
  ]);

  const mathUnit1 = await prisma.unit.create({
    data: {
      courseId: mathCourse.id,
      title: "หน่วยที่ 1: พีชคณิตพื้นฐานและสมการเชิงเส้น",
      description: "สร้างความเข้าใจตั้งแต่พื้นฐานอัตราส่วนจนถึงการแก้สมการ",
      orderIndex: 1,
    },
  });

  const mathUnit2 = await prisma.unit.create({
    data: {
      courseId: mathCourse.id,
      title: "หน่วยที่ 2: เรขาคณิตและทฤษฎีบทพีทาโกรัส",
      description: "ความสัมพันธ์ของด้านสามเหลี่ยมมุมฉากและการประยุกต์",
      orderIndex: 2,
    },
  });

  const lessonRatio = await prisma.lesson.create({
    data: {
      unitId: mathUnit1.id,
      objectiveId: mathObjRatio.id,
      title: "อัตราส่วนและร้อยละในชีวิตประจำวัน",
      summary:
        "เข้าใจความหมายของอัตราส่วน สัดส่วน และการคิดส่วนลดร้อยละอย่างแม่นยำ",
      difficulty: "BEGINNER",
      estimatedMinutes: 12,
      orderIndex: 1,
      isRemedial: false,
      imageUrl: "/images/lessons/math-equation.svg",
      videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
      everydayExample:
        "เวลาไปซื้อชานมไข่มุกแก้วละ 60 บาท แล้วร้านติดป้ายลด 20% เราจ่ายเพียง 48 บาท หรือเวลาผสมน้ำหวาน 1 ส่วนต่อน้ำ 4 ส่วน",
      contentMarkdown: `## 1. อัตราส่วน (Ratio) คืออะไร?
อัตราส่วน คือ การเปรียบเทียบปริมาณตั้งแต่สองปริมาณขึ้นไป เช่น อัตราส่วนของน้ำเชื่อมต่อน้ำเปล่าเป็น **1 : 4**

## 2. สัดส่วน (Proportion)
เมื่ออัตราส่วนสองอัตราส่วนมีค่าเท่ากัน เราเรียกว่าสัดส่วน เช่น
- 1 : 4 = 2 : 8
- ใช้หลักการ **คูณไขว้** เพื่อหาค่าที่ไม่ทราบได้

## 3. ร้อยละ (Percentage)
ร้อยละ หรือ เปอร์เซ็นต์ (%) คือ การเปรียบเทียบกับ 100 เสมอ เช่น
- ลดราคา 25% ของสินค้า 400 บาท = (25/100) × 400 = **100 บาท**
- ราคาสุทธิ = 400 - 100 = **300 บาท**`,
    },
  });

  const lessonLinearRemedial = await prisma.lesson.create({
    data: {
      unitId: mathUnit1.id,
      objectiveId: mathObjLinear.id,
      title: "ปูพื้นฐานซ่อมเสริม: กฎสมดุลของการแก้สมการ",
      summary:
        "บทเรียนซ่อมเสริมสำหรับทบทวนเครื่องหมายและการย้ายข้างสมการทีละขั้นไม่ให้สับสน",
      difficulty: "BEGINNER",
      estimatedMinutes: 10,
      orderIndex: 2,
      isRemedial: true,
      imageUrl: "/images/lessons/math-equation.svg",
      everydayExample:
        "ให้นึกถึงตาชั่งสองแขน ถ้าเอาส้มออกจากจานซ้าย 2 ผล ก็ต้องเอาออกจากจานขวา 2 ผลด้วย ตาชั่งจึงจะเท่ากันเหมือนเดิม",
      contentMarkdown: `## กฎเหล็กของสมการ: ตาชั่งสองข้างต้องสมดุลเสมอ
สมการที่มีเครื่องหมาย **=** เปรียบเสมือนตาชั่งที่สมดุล

### ขั้นตอนแก้สมการแบบไม่พลาดเครื่องหมาย
1. **แยกตัวเลขกับตัวแปร (x)** ให้อยู่คนละฝั่งของเครื่องหมาย =
2. **ทำเครื่องหมายตรงข้าม** เมื่อย้ายข้าง:
   - จาก **บวก (+)** ย้ายไปเป็น **ลบ (-)**
   - จาก **ลบ (-)** ย้ายไปเป็น **บวก (+)**
   - จาก **คูณ (×)** ย้ายไปเป็น **หาร (÷)**
3. **ตัวอย่าง:** \`x + 5 = 12\` → ลบ 5 ทั้งสองข้าง → \`x = 12 - 5 = 7\`
4. **ตรวจคำตอบเสมอ:** นำ 7 ไปแทน \`7 + 5 = 12\` (จริง!)`,
    },
  });

  const lessonLinearMain = await prisma.lesson.create({
    data: {
      unitId: mathUnit1.id,
      objectiveId: mathObjLinear.id,
      title: "การแก้สมการเชิงเส้นตัวแปรเดียวและการประยุกต์",
      summary:
        "แก้สมการหลายขั้นตอนที่มีทั้งวงเล็บและตัวแปรสองฝั่ง พร้อมแปลงโจทย์ปัญหาเป็นสมการ",
      difficulty: "INTERMEDIATE",
      estimatedMinutes: 18,
      orderIndex: 3,
      isRemedial: false,
      imageUrl: "/images/lessons/math-equation.svg",
      everydayExample:
        "หากค่าแท็กซี่เริ่มต้น 35 บาท และบวกกิโลเมตรละ 6 บาท เมื่อจ่ายไป 95 บาท เราสามารถตั้งสมการ 35 + 6x = 95 เพื่อหาระยะทาง x = 10 กม.",
      contentMarkdown: `## สมการเชิงเส้นตัวแปรเดียว
คือสมการที่มีตัวแปรเพียงตัวเดียวและเลขชี้กำลังของตัวแปรเป็น 1 เช่น \`3x - 4 = 11\`

### กลยุทธ์ 4 ขั้นตอนในการแก้สมการ
1. กระจายวงเล็บ (ถ้ามี) เช่น \`2(x + 3) = 2x + 6\`
2. รวมพจน์ที่คล้ายกันในแต่ละฝั่ง
3. ย้ายพจน์ที่มีตัวแปรไปฝั่งซ้าย และค่าคงที่ไปฝั่งขวา
4. หารด้วยสัมประสิทธิ์หน้าตัวแปรเพื่อหาค่า x

### ตัวอย่างการแปลงโจทย์ปัญหา
"สมชายมีเงินมากกว่าสมศรี 20 บาท ทั้งสองคนมีเงินรวมกัน 100 บาท"
- ให้สมศรีมีเงิน \`x\` บาท → สมชายมี \`x + 20\` บาท
- สมการ: \`x + (x + 20) = 100\` → \`2x = 80\` → \`x = 40\` บาท`,
    },
  });

  const lessonPythaRemedial = await prisma.lesson.create({
    data: {
      unitId: mathUnit2.id,
      objectiveId: mathObjPytha.id,
      title: "ปูพื้นฐานซ่อมเสริม: รู้จักด้านประกอบมุมฉากและเลขยกกำลังสอง",
      summary:
        "ฝึกแยกแยะด้านตรงข้ามมุมฉาก (c) และคำนวณกำลังสองกับรากที่สองอย่างง่าย",
      difficulty: "BEGINNER",
      estimatedMinutes: 12,
      orderIndex: 1,
      isRemedial: true,
      imageUrl: "/images/lessons/math-pythagoras.svg",
      everydayExample:
        "มุมกระดาษ A4 หรือมุมโต๊ะเรียนเป็นมุมฉาก 90 องศา ด้านที่ยาวที่สุดที่อยู่ตรงข้ามมุมฉากนั้นคือด้าน c เสมอ",
      contentMarkdown: `## ก่อนใช้พีทาโกรัส ต้องหาด้าน c ให้เจอก่อน!
ในรูปสามเหลี่ยมมุมฉาก:
- **ด้านตรงข้ามมุมฉาก (c)** คือด้านที่อยู่ตรงข้ามสัญลักษณ์มุมฉาก 90° และเป็น **ด้านที่ยาวที่สุดเสมอ**
- **ด้านประกอบมุมฉาก (a และ b)** คือสองด้านที่ติดกับมุมฉาก

### ข้อควรระวังที่พบบ่อย
- \`a²\` หมายถึง \`a × a\` **ไม่ใช่** \`a × 2\`
- เช่น \`3² = 3 × 3 = 9\` (ไม่ใช่ 6!)
- \`4² = 4 × 4 = 16\`
- ดังนั้น \`3² + 4² = 9 + 16 = 25\` และเพราะ \`5 × 5 = 25\` จึงได้ \`c = 5\``,
    },
  });

  const lessonPythaChallenge = await prisma.lesson.create({
    data: {
      unitId: mathUnit2.id,
      objectiveId: mathObjPytha.id,
      title: "ทฤษฎีบทพีทาโกรัสและการประยุกต์ขั้นท้าทาย",
      summary:
        "ประยุกต์สูตร c² = a² + b² กับโจทย์ความสูงบันได ระยะทางแนวทแยง และบทกลับพีทาโกรัส",
      difficulty: "ADVANCED",
      estimatedMinutes: 20,
      orderIndex: 2,
      isRemedial: false,
      imageUrl: "/images/lessons/math-pythagoras.svg",
      everydayExample:
        "ช่างพาดบันไดยาว 5 เมตรกับกำแพง โดยฐานบันไดห่างจากกำแพง 3 เมตร ปลายบันไดจะสูงจากพื้น 4 เมตรพอดี (ชุดตัวเลข 3-4-5)",
      contentMarkdown: `## ทฤษฎีบทพีทาโกรัส: c² = a² + b²
ในรูปสามเหลี่ยมมุมฉากใดๆ พื้นที่สี่เหลี่ยมจัตุรัสบนด้านตรงข้ามมุมฉาก เท่ากับผลบวกของพื้นที่สี่เหลี่ยมจัตุรัสบนด้านประกอบมุมฉากทั้งสอง

### ชุดตัวเลขสามเหลี่ยมมุมฉากที่ควรรู้ (Pythagorean Triples)
- **3, 4, 5** (และพหุคูณ เช่น 6, 8, 10)
- **5, 12, 13**
- **8, 15, 17**

### บทกลับของทฤษฎีบทพีทาโกรัส
หากทราบความยาวทั้ง 3 ด้าน แล้วพบว่า \`c² = a² + b²\` แสดงว่าสามเหลี่ยมรูปนั้น **เป็นสามเหลี่ยมมุมฉากแน่นอน**`,
    },
  });

  // Quizzes for Math Course
  const mathDiagnostic = await prisma.quiz.create({
    data: {
      courseId: mathCourse.id,
      title: "แบบทดสอบวัดพื้นฐาน: คณิตศาสตร์ ม.2",
      description: "ประเมินความเข้าใจรายหัวข้อเพื่อจัดเส้นทางการเรียนรู้เฉพาะตัวคุณ",
      type: "DIAGNOSTIC",
      difficulty: "MEDIUM",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: mathObjRatio.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "เสื้อราคา 500 บาท ลดราคา 20% จะต้องจ่ายเงินกี่บาท?",
            options: ["380 บาท", "400 บาท", "420 บาท", "480 บาท"],
            correctAnswer: "400 บาท",
            explanation: "ลด 20% ของ 500 = 100 บาท ดังนั้นจ่าย 500 - 100 = 400 บาท",
            hint: "ลองหา 20% ของ 500 บาทก่อน แล้วนำไปลบออกจากราคาเต็ม",
            difficulty: "EASY",
            orderIndex: 1,
          },
          {
            objectiveId: mathObjRatio.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "อัตราส่วนน้ำส้มต่อน้ำเปล่าเป็น 2 : 5 ถ้าใช้น้ำส้ม 6 แก้ว ต้องใช้น้ำเปล่ากี่แก้ว?",
            options: ["10 แก้ว", "12 แก้ว", "15 แก้ว", "18 แก้ว"],
            correctAnswer: "15 แก้ว",
            explanation: "2 เพิ่มเป็น 6 คือคูณ 3 ดังนั้น 5 × 3 = 15 แก้ว",
            hint: "ดูว่าเลข 2 คูณอะไรถึงได้ 6 แล้วนำตัวเลขเดียวกันไปคูณ 5",
            difficulty: "EASY",
            orderIndex: 2,
          },
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "จากสมการ 3x - 7 = 14 ค่าของ x เท่ากับข้อใด?",
            options: ["5", "6", "7", "8"],
            correctAnswer: "7",
            explanation: "ย้าย -7 ไปบวกได้ 3x = 21 จากนั้นหาร 3 ได้ x = 7",
            hint: "ขั้นแรกให้กำจัด -7 โดยบวก 7 ทั้งสองข้างของสมการ",
            difficulty: "MEDIUM",
            orderIndex: 3,
          },
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "จากสมการ 2(x + 4) = 18 ค่าของ x คือเท่าใด?",
            options: ["3", "5", "7", "9"],
            correctAnswer: "5",
            explanation: "หาร 2 ทั้งสองข้างได้ x + 4 = 9 ดังนั้น x = 5",
            hint: "ลองหาร 2 ทั้งสองข้างของสมการ หรือกระจาย 2 เข้าไปในวงเล็บก่อน",
            difficulty: "MEDIUM",
            orderIndex: 4,
          },
          {
            objectiveId: mathObjPytha.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "รูปสามเหลี่ยมมุมฉากมีด้านประกอบมุมฉากยาว 6 ซม. และ 8 ซม. ด้านตรงข้ามมุมฉากยาวกี่ ซม.?",
            options: ["10 ซม.", "12 ซม.", "14 ซม.", "48 ซม."],
            correctAnswer: "10 ซม.",
            explanation: "c² = 6² + 8² = 36 + 64 = 100 ดังนั้น c = 10 ซม.",
            hint: "ใช้สูตร c² = a² + b² โดยนำ 6 ยกกำลังสองบวกกับ 8 ยกกำลังสอง",
            difficulty: "MEDIUM",
            orderIndex: 5,
          },
          {
            objectiveId: mathObjPytha.id,
            questionType: "TRUE_FALSE",
            prompt: "สามเหลี่ยมที่มีความยาวด้าน 5, 12, 13 หน่วย เป็นรูปสามเหลี่ยมมุมฉากใช่หรือไม่?",
            options: ["จริง (ใช่)", "เท็จ (ไม่ใช่)"],
            correctAnswer: "จริง (ใช่)",
            explanation: "เพราะ 5² + 12² = 25 + 144 = 169 = 13² จึงเป็นสามเหลี่ยมมุมฉาก",
            hint: "ลองเช็กว่า 5² + 12² เท่ากับ 13² หรือไม่",
            difficulty: "MEDIUM",
            orderIndex: 6,
          },
        ],
      },
    },
  });

  // Pre-test, Practice, Post-test for Linear Equations Main Lesson
  await prisma.quiz.create({
    data: {
      courseId: mathCourse.id,
      lessonId: lessonLinearMain.id,
      title: "แบบทดสอบก่อนเรียน: สมการเชิงเส้นตัวแปรเดียว",
      type: "PRE_TEST",
      difficulty: "MEDIUM",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "ข้อใดเป็นคำตอบของสมการ x + 9 = 15?",
            options: ["4", "5", "6", "24"],
            correctAnswer: "6",
            explanation: "15 - 9 = 6",
            hint: "หาจำนวนที่บวกกับ 9 แล้วได้ 15",
            difficulty: "EASY",
            orderIndex: 1,
          },
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "ถ้า 4x = 28 แล้ว x มีค่าเท่าไร?",
            options: ["6", "7", "8", "24"],
            correctAnswer: "7",
            explanation: "28 ÷ 4 = 7",
            hint: "4 คูณอะไรได้ 28",
            difficulty: "EASY",
            orderIndex: 2,
          },
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "จากสมการ 5x - 3 = 2x + 9 ค่าของ x คือข้อใด?",
            options: ["2", "3", "4", "6"],
            correctAnswer: "4",
            explanation: "5x - 2x = 9 + 3 → 3x = 12 → x = 4",
            hint: "ย้าย 2x มาลบฝั่งซ้าย และย้าย -3 ไปบวกฝั่งขวา",
            difficulty: "HARD",
            orderIndex: 3,
          },
        ],
      },
    },
  });

  await prisma.quiz.create({
    data: {
      courseId: mathCourse.id,
      lessonId: lessonLinearMain.id,
      title: "แบบฝึกหัดปรับระดับ: สมการเชิงเส้นตัวแปรเดียว",
      type: "PRACTICE",
      difficulty: "MEDIUM",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "[ระดับพื้นฐาน] จากสมการ x - 8 = 12 ค่า x เท่ากับข้อใด?",
            options: ["4", "16", "20", "24"],
            correctAnswer: "20",
            explanation: "บวก 8 ทั้งสองข้างจะได้ x = 12 + 8 = 20",
            hint: "จาก -8 เมื่อย้ายข้างไปฝั่งขวา เครื่องหมายจะเปลี่ยนเป็นอะไรครับ?",
            difficulty: "EASY",
            orderIndex: 1,
          },
          {
            objectiveId: mathObjLinear.id,
            questionType: "FILL_BLANK",
            prompt: "[ระดับกลาง] จงหาค่า x จากสมการ 3x + 5 = 26 (พิมพ์เฉพาะตัวเลข)",
            options: ["5", "6", "7", "8"],
            correctAnswer: "7",
            explanation: "3x = 26 - 5 = 21 ดังนั้น x = 21 ÷ 3 = 7",
            hint: "ลบ 5 ออกจาก 26 ก่อน แล้วค่อยหารด้วย 3",
            difficulty: "MEDIUM",
            orderIndex: 2,
          },
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "[ระดับท้าทาย] สองเท่าของจำนวนหนึ่งรวมกับ 7 มีค่าเท่ากับ 31 จำนวนนั้นคือข้อใด?",
            options: ["10", "12", "14", "19"],
            correctAnswer: "12",
            explanation: "ตั้งสมการ 2x + 7 = 31 → 2x = 24 → x = 12",
            hint: "ลองเปลี่ยนประโยคภาษาไทยเป็นสมการ 2x + 7 = 31 ก่อน",
            difficulty: "HARD",
            orderIndex: 3,
          },
        ],
      },
    },
  });

  await prisma.quiz.create({
    data: {
      courseId: mathCourse.id,
      lessonId: lessonLinearMain.id,
      title: "แบบทดสอบหลังเรียน: สมการเชิงเส้นตัวแปรเดียว",
      type: "POST_TEST",
      difficulty: "MEDIUM",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "คำตอบของสมการ 2x + 6 = 18 คือข้อใด?",
            options: ["4", "5", "6", "12"],
            correctAnswer: "6",
            explanation: "2x = 12 → x = 6",
            hint: "ลบ 6 ทั้งสองข้างแล้วหาร 2",
            difficulty: "EASY",
            orderIndex: 1,
          },
          {
            objectiveId: mathObjLinear.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "คำตอบของสมการ 4(x - 2) = 16 คือข้อใด?",
            options: ["4", "5", "6", "8"],
            correctAnswer: "6",
            explanation: "x - 2 = 4 → x = 6",
            hint: "หาร 4 ทั้งสองข้างก่อนได้ x - 2 = 4",
            difficulty: "MEDIUM",
            orderIndex: 2,
          },
          {
            objectiveId: mathObjLinear.id,
            questionType: "TRUE_FALSE",
            prompt: "ค่า x = 3 เป็นคำตอบของสมการ 5x - 4 = 11 ใช่หรือไม่?",
            options: ["จริง (ใช่)", "เท็จ (ไม่ใช่)"],
            correctAnswer: "จริง (ใช่)",
            explanation: "5(3) - 4 = 15 - 4 = 11 เป็นจริง",
            hint: "ลองแทน x ด้วย 3 ใน 5x - 4 ดูว่าได้ 11 หรือไม่",
            difficulty: "EASY",
            orderIndex: 3,
          },
        ],
      },
    },
  });

  // Pre/Practice/Post for Pythagoras Challenge Lesson & Ratio Lesson
  await prisma.quiz.create({
    data: {
      courseId: mathCourse.id,
      lessonId: lessonPythaChallenge.id,
      title: "แบบทดสอบหลังเรียน: ทฤษฎีบทพีทาโกรัส",
      type: "POST_TEST",
      difficulty: "HARD",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: mathObjPytha.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "บันไดยาว 13 เมตร พาดกับกำแพงโดยโคนบันไดห่างกำแพง 5 เมตร ปลายบันไดสูงกี่เมตร?",
            options: ["8 เมตร", "10 เมตร", "12 เมตร", "18 เมตร"],
            correctAnswer: "12 เมตร",
            explanation: "a² = 13² - 5² = 169 - 25 = 144 → a = 12 เมตร",
            hint: "บันไดคือด้านตรงข้ามมุมฉาก (c = 13) ส่วนระยะห่างคือ b = 5",
            difficulty: "HARD",
            orderIndex: 1,
          },
          {
            objectiveId: mathObjPytha.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "ข้อใดคือชุดความยาวด้านของสามเหลี่ยมมุมฉาก?",
            options: ["2, 3, 4", "6, 8, 10", "5, 6, 7", "4, 5, 6"],
            correctAnswer: "6, 8, 10",
            explanation: "6² + 8² = 36 + 64 = 100 = 10²",
            hint: "ตรวจสอบคู่ที่ a² + b² = c²",
            difficulty: "MEDIUM",
            orderIndex: 2,
          },
        ],
      },
    },
  });

  await prisma.quiz.create({
    data: {
      courseId: mathCourse.id,
      lessonId: lessonPythaRemedial.id,
      title: "แบบฝึกซ่อมเสริม: พื้นฐานพีทาโกรัส",
      type: "POST_TEST",
      difficulty: "EASY",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: mathObjPytha.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "ค่าของ 4² + 3² เท่ากับเท่าใด?",
            options: ["14", "25", "49", "7"],
            correctAnswer: "25",
            explanation: "4² = 16 และ 3² = 9 รวมกันได้ 25",
            hint: "4² คือ 4 × 4 ไม่ใช่ 4 × 2",
            difficulty: "EASY",
            orderIndex: 1,
          },
          {
            objectiveId: mathObjPytha.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "ด้านที่ยาวที่สุดของรูปสามเหลี่ยมมุมฉากเรียกว่าอะไร?",
            options: [
              "ด้านประกอบมุมฉาก",
              "ด้านตรงข้ามมุมฉาก",
              "ฐานของสามเหลี่ยม",
              "เส้นมัธยฐาน",
            ],
            correctAnswer: "ด้านตรงข้ามมุมฉาก",
            explanation: "ด้านที่อยู่ตรงข้ามมุมฉาก 90 องศา จะยาวที่สุดเสมอ",
            hint: "อยู่ตรงข้ามมุม 90 องศาครับ",
            difficulty: "EASY",
            orderIndex: 2,
          },
        ],
      },
    },
  });

  // 5. Course 2: Science M.2
  const sciCourse = await prisma.course.create({
    data: {
      title: "วิทยาศาสตร์ ม.2: แรง การเคลื่อนที่ และพลังงาน",
      slug: "science-m2-forces-energy",
      description:
        "สำรวจกฎการเคลื่อนที่ของนิวตัน แรงลัพธ์ งาน และพลังงานกลผ่านตัวอย่างจริงในชีวิตประจำวัน",
      subject: "วิทยาศาสตร์",
      gradeLevel: "ม.2",
      thumbnailUrl: "/images/lessons/science-forces.svg",
      accentColor: "#EA580C",
      creatorId: teacherUser.id,
    },
  });

  const [sciObjForce, sciObjEnergy] = await Promise.all([
    prisma.learningObjective.create({
      data: {
        courseId: sciCourse.id,
        code: "SCI-2.1",
        title: "แรงลัพธ์และกฎการเคลื่อนที่",
        description: "คำนวณแรงลัพธ์และอธิบายผลของแรงต่อการเคลื่อนที่ของวัตถุ",
      },
    }),
    prisma.learningObjective.create({
      data: {
        courseId: sciCourse.id,
        code: "SCI-2.2",
        title: "งานและพลังงานกล",
        description: "คำนวณงาน พลังงานจลน์ และพลังงานศักย์โน้มถ่วง",
      },
    }),
  ]);

  const sciUnit1 = await prisma.unit.create({
    data: {
      courseId: sciCourse.id,
      title: "หน่วยที่ 1: แรงและกฎการเคลื่อนที่",
      description: "แรงลัพธ์ แรงเสียดทาน และสมดุลกล",
      orderIndex: 1,
    },
  });

  const lessonForces = await prisma.lesson.create({
    data: {
      unitId: sciUnit1.id,
      objectiveId: sciObjForce.id,
      title: "แรงลัพธ์และกฎการเคลื่อนที่ของนิวตัน",
      summary:
        "เข้าใจการรวมแรงในทิศทางเดียวกันและตรงข้ามกัน พร้อมกฎข้อที่ 1 และ 2 ของนิวตัน",
      difficulty: "INTERMEDIATE",
      estimatedMinutes: 15,
      orderIndex: 1,
      isRemedial: false,
      imageUrl: "/images/lessons/science-forces.svg",
      everydayExample:
        "เวลาชักเย่อ ทีมที่ออกแรงดึงมากกว่าจะมีแรงลัพธ์ชนะอีกฝั่ง เชือกจึงเคลื่อนที่ไปทางทีมนั้น หรือเมื่อรถเบรกกะทันหัน ตัวเราพุ่งไปข้างหน้าเพราะความเฉื่อย",
      contentMarkdown: `## แรงลัพธ์ (Resultant Force)
แรงเป็นปริมาณเวกเตอร์ที่มีทั้ง **ขนาด** และ **ทิศทาง** (หน่วยเป็น นิวตัน, N)
- แรงทิศทางเดียวกัน → นำมา **บวก** กัน
- แรงทิศทางตรงข้ามกัน → นำมา **ลบ** กัน โดยทิศตามแรงที่มากกว่า

## กฎของนิวตันที่ควรรู้
1. **กฎข้อที่ 1 (ความเฉื่อย):** ถ้าแรงลัพธ์ = 0 วัตถุที่หยุดนิ่งจะหยุดนิ่งต่อไป และวัตถุที่เคลื่อนที่จะเคลื่อนที่ด้วยความเร็วคงที่
2. **กฎข้อที่ 2:** \`ΣF = m × a\` ยิ่งออกแรงมาก วัตถุยิ่งมีความเร่งมาก`,
    },
  });

  const lessonEnergy = await prisma.lesson.create({
    data: {
      unitId: sciUnit1.id,
      objectiveId: sciObjEnergy.id,
      title: "งานและพลังงานกลในชีวิตประจำวัน",
      summary:
        "แยกความแตกต่างของงานทางฟิสิกส์ พลังงานจลน์ และพลังงานศักย์โน้มถ่วง",
      difficulty: "INTERMEDIATE",
      estimatedMinutes: 15,
      orderIndex: 2,
      isRemedial: false,
      imageUrl: "/images/lessons/science-forces.svg",
      everydayExample:
        "การถือกระเป๋าเดินไปตามทางราบ งานจากแรงหิ้วเป็น 0 เพราะทิศแรงตั้งฉากกับการเคลื่อนที่ แต่การยกกระเป๋าขึ้นบันไดเกิดงานจริง!",
      contentMarkdown: `## งานทางวิทยาศาสตร์ (Work)
\`W = F × s\` (เมื่อแรงมีทิศเดียวกับการเคลื่อนที่)
- หากออกแรงแล้ววัตถุ **ไม่เคลื่อนที่** (s = 0) งานเท่ากับ **0 จูล**
- หากแรง **ตั้งฉาก** กับทิศการเคลื่อนที่ งานก็เท่ากับ **0 จูล** เช่นกัน

## พลังงานกล
- **พลังงานศักย์โน้มถ่วง (Ep = mgh):** ขึ้นกับความสูง ยิ่งสูงยิ่งมีมาก
- **พลังงานจลน์ (Ek = 1/2 mv²):** ขึ้นกับความเร็ว ยิ่งเร็วยิ่งมีมาก`,
    },
  });

  await prisma.quiz.create({
    data: {
      courseId: sciCourse.id,
      title: "แบบทดสอบวัดพื้นฐาน: วิทยาศาสตร์ ม.2",
      type: "DIAGNOSTIC",
      difficulty: "MEDIUM",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: sciObjForce.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "เด็กสองคนออกแรงผลักกล่องไปทางขวาคนละ 15 N และ 10 N แรงลัพธ์มีค่าเท่าใด?",
            options: ["5 N ไปทางซ้าย", "5 N ไปทางขวา", "25 N ไปทางขวา", "150 N"],
            correctAnswer: "25 N ไปทางขวา",
            explanation: "แรงไปในทิศทางเดียวกันให้นำขนาดมารวมกัน: 15 + 10 = 25 N",
            hint: "แรงทั้งสองมีทิศทางเดียวกัน ต้องนำมาบวกหรือลบกันครับ?",
            difficulty: "EASY",
            orderIndex: 1,
          },
          {
            objectiveId: sciObjEnergy.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "ข้อใดเกิด 'งาน' ตามความหมายทางวิทยาศาสตร์?",
            options: [
              "ออกแรงดันกำแพงแต่กำแพงไม่ขยับ",
              "ถือหนังสือยืนรอรถเมล์นิ่งๆ",
              "ออกแรงยกกล่องขึ้นวางบนชั้น",
              "นั่งคิดเลขในห้องเรียน",
            ],
            correctAnswer: "ออกแรงยกกล่องขึ้นวางบนชั้น",
            explanation: "มีการออกแรงและวัตถุเคลื่อนที่ในทิศเดียวกับแรง",
            hint: "งานทางวิทยาศาสตร์ต้องมีทั้งแรงและการเคลื่อนที่ในแนวเดียวกับแรง",
            difficulty: "MEDIUM",
            orderIndex: 2,
          },
        ],
      },
    },
  });

  await prisma.quiz.create({
    data: {
      courseId: sciCourse.id,
      lessonId: lessonForces.id,
      title: "แบบทดสอบหลังเรียน: แรงลัพธ์และกฎของนิวตัน",
      type: "POST_TEST",
      difficulty: "MEDIUM",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: sciObjForce.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "ออกแรง 20 N ไปทางขวา และแรงเสียดทานต้าน 6 N ไปทางซ้าย แรงลัพธ์คือข้อใด?",
            options: ["14 N ไปทางขวา", "26 N ไปทางขวา", "14 N ไปทางซ้าย", "6 N ไปทางซ้าย"],
            correctAnswer: "14 N ไปทางขวา",
            explanation: "แรงทิศตรงข้ามลบกัน: 20 - 6 = 14 N ตามทิศแรงที่มากกว่า",
            hint: "แรงสองแรงสวนทางกัน ให้นำมาลบกัน",
            difficulty: "EASY",
            orderIndex: 1,
          },
        ],
      },
    },
  });

  // 6. Course 3: English M.2
  const engCourse = await prisma.course.create({
    data: {
      title: "ภาษาอังกฤษ ม.2: การสื่อสารและไวยากรณ์ประยุกต์",
      slug: "english-m2-tenses-reading",
      description:
        "ฝึกใช้ Present & Past Simple อย่างเป็นธรรมชาติ พร้อมเทคนิคการอ่านจับใจความสำคัญ (Main Idea)",
      subject: "ภาษาอังกฤษ",
      gradeLevel: "ม.2",
      thumbnailUrl: "/images/lessons/english-grammar.svg",
      accentColor: "#7C3AED",
      creatorId: teacherUser.id,
    },
  });

  const engObjTense = await prisma.learningObjective.create({
    data: {
      courseId: engCourse.id,
      code: "ENG-2.1",
      title: "Present Simple vs Past Simple",
      description: "เลือกใช้รูปกริยาได้ตรงกับบริบทเวลาปัจจุบันและอดีต",
    },
  });

  const engUnit1 = await prisma.unit.create({
    data: {
      courseId: engCourse.id,
      title: "Unit 1: Everyday Tenses in Action",
      orderIndex: 1,
    },
  });

  const lessonEngTense = await prisma.lesson.create({
    data: {
      unitId: engUnit1.id,
      objectiveId: engObjTense.id,
      title: "Present Simple vs Past Simple ใช้ต่างกันอย่างไร?",
      summary: "แยกแยะกิจวัตรประจำวันกับเหตุการณ์ในอดีตพร้อมคำบอกเวลา (Time Markers)",
      difficulty: "INTERMEDIATE",
      estimatedMinutes: 14,
      orderIndex: 1,
      isRemedial: false,
      imageUrl: "/images/lessons/english-grammar.svg",
      everydayExample:
        "พูดถึงกิจวัตรใช้ Present: 'I drink milk every morning.' แต่เล่าเรื่องเมื่อวานใช้ Past: 'Yesterday I drank orange juice.'",
      contentMarkdown: `## 1. Present Simple (ปัจจุบัน / กิจวัตร)
ใช้กับเรื่องจริงทั่วไปหรือสิ่งที่ทำเป็นประจำ (every day, always, usually)
- ประธานเอกพจน์ (He, She, It) กริยาเติม **-s / -es** เช่น *She walks to school.*

## 2. Past Simple (อดีตที่จบไปแล้ว)
ใช้กับเหตุการณ์ที่มีคำบอกเวลาในอดีต (yesterday, last week, ago)
- ใช้กริยาช่อง 2 (**V.2**) เช่น *went, studied, played*`,
    },
  });

  await prisma.quiz.create({
    data: {
      courseId: engCourse.id,
      lessonId: lessonEngTense.id,
      title: "แบบทดสอบหลังเรียน: Present vs Past Simple",
      type: "POST_TEST",
      difficulty: "MEDIUM",
      passingScore: 60,
      questions: {
        create: [
          {
            objectiveId: engObjTense.id,
            questionType: "MULTIPLE_CHOICE",
            prompt: "Yesterday, Pim _____ to the science museum with her class.",
            options: ["go", "goes", "went", "going"],
            correctAnswer: "went",
            explanation: "มีคำว่า Yesterday บอกอดีต จึงใช้กริยาช่อง 2 คือ went",
            hint: "สังเกตคำบอกเวลาคำแรกของประโยคคือ Yesterday",
            difficulty: "EASY",
            orderIndex: 1,
          },
        ],
      },
    },
  });

  // 7. Seed Learning Profiles, Attempts, Progress & Recommendations for Student 1 & Student 2
  await prisma.learningProfile.create({
    data: {
      userId: student1.id,
      gradeLevel: "ม.2",
      preferredSubjects: ["คณิตศาสตร์", "วิทยาศาสตร์"],
      targetTopics: ["สมการเชิงเส้นตัวแปรเดียว", "ทฤษฎีบทพีทาโกรัส", "แรงลัพธ์"],
      strengthTopics: [
        { objectiveId: mathObjRatio.id, title: mathObjRatio.title, score: 90 },
        { objectiveId: sciObjForce.id, title: sciObjForce.title, score: 85 },
      ],
      weaknessTopics: [
        { objectiveId: mathObjPytha.id, title: mathObjPytha.title, score: 45 },
      ],
      learningPace: "STANDARD",
      recommendedDiff: "MEDIUM",
      totalXp: 420,
      streakDays: 4,
      onboardingCompleted: true,
    },
  });

  await prisma.quizAttempt.create({
    data: {
      userId: student1.id,
      quizId: mathDiagnostic.id,
      scorePercent: 67,
      correctCount: 4,
      totalCount: 6,
      timeSpentSeconds: 245,
      topicBreakdown: [
        {
          objectiveId: mathObjRatio.id,
          title: mathObjRatio.title,
          correct: 2,
          total: 2,
          percent: 100,
        },
        {
          objectiveId: mathObjLinear.id,
          title: mathObjLinear.title,
          correct: 2,
          total: 2,
          percent: 100,
        },
        {
          objectiveId: mathObjPytha.id,
          title: mathObjPytha.title,
          correct: 0,
          total: 2,
          percent: 0,
        },
      ],
      answers: [],
    },
  });

  await prisma.learningProgress.createMany({
    data: [
      {
        userId: student1.id,
        lessonId: lessonRatio.id,
        status: "COMPLETED",
        completionPercent: 100,
        timeSpentSeconds: 780,
        preTestScore: 70,
        postTestScore: 95,
        masteryScore: 95,
      },
      {
        userId: student1.id,
        lessonId: lessonLinearMain.id,
        status: "IN_PROGRESS",
        completionPercent: 60,
        timeSpentSeconds: 640,
        preTestScore: 55,
        postTestScore: null,
        masteryScore: 68,
      },
      {
        userId: student1.id,
        lessonId: lessonForces.id,
        status: "COMPLETED",
        completionPercent: 100,
        timeSpentSeconds: 900,
        preTestScore: 60,
        postTestScore: 88,
        masteryScore: 88,
      },
      {
        userId: student1.id,
        lessonId: lessonPythaRemedial.id,
        status: "NEEDS_REVIEW",
        completionPercent: 25,
        timeSpentSeconds: 320,
        preTestScore: 40,
        postTestScore: null,
        masteryScore: 40,
      },
    ],
  });

  await prisma.recommendation.createMany({
    data: [
      {
        userId: student1.id,
        lessonId: lessonPythaRemedial.id,
        type: "REMEDIAL",
        title: "ซ่อมเสริมด่วน: พื้นฐานด้านตรงข้ามมุมฉากและกำลังสอง",
        reason:
          "ผลทดสอบพื้นฐานหัวข้อทฤษฎีบทพีทาโกรัสได้ต่ำกว่าเกณฑ์ 60% แนะนำทบทวนบทปูพื้นฐานก่อน",
        priority: 1,
      },
      {
        userId: student1.id,
        lessonId: lessonLinearMain.id,
        type: "NEXT_STEP",
        title: "เรียนต่อ: การแก้สมการเชิงเส้นตัวแปรเดียว",
        reason: "คุณเรียนค้างไว้ 60% และทำคะแนนพื้นฐานในหัวข้อนี้ได้ดี",
        priority: 2,
      },
      {
        userId: student1.id,
        lessonId: lessonEnergy.id,
        type: "CHALLENGE",
        title: "ต่อยอดวิทยาศาสตร์: งานและพลังงานกล",
        reason: "คุณผ่านหัวข้อแรงลัพธ์ด้วยคะแนน 88% พร้อมก้าวสู่บทถัดไปแล้ว",
        priority: 3,
      },
    ],
  });

  await prisma.userAchievement.createMany({
    data: [
      { userId: student1.id, achievementId: achievements[0].id },
      { userId: student1.id, achievementId: achievements[1].id },
      { userId: student1.id, achievementId: achievements[3].id },
    ],
  });

  // Student 2 (At-risk profile for Teacher Dashboard demo)
  await prisma.learningProfile.create({
    data: {
      userId: student2.id,
      gradeLevel: "ม.2",
      preferredSubjects: ["คณิตศาสตร์"],
      targetTopics: ["สมการเชิงเส้นตัวแปรเดียว"],
      strengthTopics: [],
      weaknessTopics: [
        { objectiveId: mathObjLinear.id, title: mathObjLinear.title, score: 35 },
        { objectiveId: mathObjPytha.id, title: mathObjPytha.title, score: 40 },
      ],
      learningPace: "SUPPORT",
      recommendedDiff: "EASY",
      totalXp: 150,
      streakDays: 2,
      onboardingCompleted: true,
    },
  });

  await prisma.quizAttempt.create({
    data: {
      userId: student2.id,
      quizId: mathDiagnostic.id,
      scorePercent: 33,
      correctCount: 2,
      totalCount: 6,
      timeSpentSeconds: 310,
      topicBreakdown: [
        {
          objectiveId: mathObjRatio.id,
          title: mathObjRatio.title,
          correct: 1,
          total: 2,
          percent: 50,
        },
        {
          objectiveId: mathObjLinear.id,
          title: mathObjLinear.title,
          correct: 1,
          total: 2,
          percent: 50,
        },
        {
          objectiveId: mathObjPytha.id,
          title: mathObjPytha.title,
          correct: 0,
          total: 2,
          percent: 0,
        },
      ],
      answers: [],
    },
  });

  await prisma.learningProgress.create({
    data: {
      userId: student2.id,
      lessonId: lessonLinearRemedial.id,
      status: "NEEDS_REVIEW",
      completionPercent: 40,
      timeSpentSeconds: 510,
      preTestScore: 35,
      postTestScore: 45,
      masteryScore: 45,
    },
  });

  await prisma.aIConversation.create({
    data: {
      userId: student1.id,
      lessonId: lessonLinearMain.id,
      difficultyMode: "STANDARD",
      detectedMisconceptions: [
        "สับสนเรื่องการเปลี่ยนเครื่องหมายเมื่อย้ายข้างจากบวกเป็นลบ",
      ],
      messages: [
        {
          id: "m1",
          role: "user",
          content: "ทำไมเวลาเราแก้สมการ 2x + 4 = 12 ต้องเอา 4 ไปลบด้านขวาครับ?",
          timestamp: new Date().toISOString(),
        },
        {
          id: "m2",
          role: "assistant",
          content:
            "คำถามยอดเยี่ยมเลยครับ น้องต้นกล้า! ลองนึกถึงตาชั่งสองแขน ถ้าด้านซ้ายมีถุงปริศนา 2 ถุงกับลูกตุ้ม 4 กิโล และด้านขวามีลูกตุ้ม 12 กิโล หากเราอยากรู้ว่าถุงปริศนา 2 ถุงหนักเท่าไร เราต้องเอาลูกตุ้ม 4 กิโลออกจากทั้งสองข้างพร้อมกัน ตาชั่งจึงจะยังเท่ากันครับ\n\n❓ คำถามชวนคิด: หลังจากลบ 4 ทั้งสองข้างแล้ว ด้านขวาจะเหลือลูกตุ้มกี่กิโลครับ?",
          mode: "STANDARD",
          timestamp: new Date().toISOString(),
        },
      ],
    },
  });

  console.log("✅ Seed completed successfully!");
  console.log("Demo accounts (Password: LearnMate123!):");
  console.log(` - Student 1: ${student1.email}`);
  console.log(` - Student 2 (At-risk): ${student2.email}`);
  console.log(` - Teacher: ${teacherUser.email}`);
  console.log(` - Admin: ${adminUser.email}`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
