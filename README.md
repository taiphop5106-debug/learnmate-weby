# LearnMate — AI-Powered Personalized Learning Platform

**LearnMate** คือเว็บแอปพลิเคชันด้าน EdTech ที่พัฒนาด้วย Next.js (App Router), TypeScript, Tailwind CSS, Prisma ORM และ Recharts เพื่อวิเคราะห์พื้นฐาน จุดแข็ง จุดอ่อน และความเข้าใจผิดของผู้เรียนแบบรายหัวข้อ พร้อมสร้าง **Personalized Learning Path** และ **AI Tutor (Socratic Method)** รองรับภาษาไทยเต็มรูปแบบ

เอกสารสถาปัตยกรรมฉบับเต็ม (System Architecture, User Flow, Database Schema, UI Sitemap และ Roadmap): ดูได้ที่ [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)

---

## ความสามารถหลัก (Implemented Features)

1. **Authentication & RBAC (3 Roles: Student, Teacher, Admin)**
   - สมัครสมาชิก เข้าสู่ระบบ ออกจากระบบ ด้วยรหัสผ่านที่เข้ารหัส `scrypt` และ HttpOnly Signed JWT (`jose`)
   - ป้องกัน Route ผ่าน `src/proxy.ts` และตรวจสอบสิทธิ์ระดับ API ฝั่ง Server ทุก Endpoint
2. **Student Onboarding & Diagnostic Test**
   - เลือกระดับชั้น รายวิชา และหัวข้อเป้าหมาย
   - ทำแบบทดสอบวัดพื้นฐาน (Diagnostic Test) ที่ประเมินผลแยกตามจุดประสงค์การเรียนรู้ (`LearningObjective`) และสร้าง `LearningProfile`
3. **Personalized Learning Engine**
   - จัดลำดับบทเรียนอัตโนมัติ (บทซ่อมเสริมสำหรับหัวข้อ < 60%, บทเรียนถัดไป, ทบทวนความรู้เดิม, โจทย์ท้าทายสำหรับหัวข้อ ≥ 85%)
   - ปรับระดับความยากแบบฝึกหัด (`EASY`, `MEDIUM`, `HARD`) ตามผลคะแนนล่าสุด
4. **AI Tutor (Socratic Method & Practice Guard)**
   - ตอบคำถามจากเนื้อหาบทเรียนที่ได้รับอนุญาต รองรับภาษาไทย
   - ปรับระดับคำอธิบายได้ 3 ระดับ: `เข้าใจง่าย`, `มาตรฐาน`, `ลึกซึ้ง` พร้อมตัวอย่างจากชีวิตประจำวันและคำถามนำ
   - **Practice Guard:** ไม่เฉลยคำตอบทันทีระหว่างผู้เรียนกำลังทำแบบฝึกหัดหรือแบบทดสอบ
   - วิเคราะห์ความเข้าใจผิด (Misconception Detection) และบันทึกลงฐานข้อมูล
   - รองรับ `GEMINI_API_KEY` หรือ `OPENAI_API_KEY` ฝั่ง Server และมี **Built-in Thai Socratic Engine** ทำงานได้ทันทีแม้ยังไม่ตั้งค่า API Key ภายนอก
5. **Learning Management & Analytics**
   - รายวิชา หน่วยการเรียนรู้ บทเรียน (ข้อความ ภาพประกอบ วิดีโอ ตัวอย่างชีวิตจริง) Pre-Test, Practice, Post-Test, บันทึกเวลาเรียน, XP และ Achievements
   - กราฟ Recharts แสดงคะแนนรายหัวข้อ, Pre-Test vs Post-Test, พัฒนาการล่าสุด, เวลาที่ใช้เรียน, จุดแข็ง/จุดอ่อน และคำแนะนำถัดไป
6. **Teacher & Admin Portals**
   - ครูดูภาพรวมทั้งห้อง, ผลรายบุคคล, ผู้เรียนที่ต้องการความช่วยเหลือ (At-Risk), คำแนะนำกิจกรรมซ่อมเสริม และสร้างรายวิชา/บทเรียน/ข้อสอบใหม่ได้จริง
   - ผู้ดูแลระบบจัดการ Role, เปิด/ระงับบัญชีผู้ใช้ และเผยแพร่/ซ่อนรายวิชาได้

---

## การติดตั้งและเริ่มต้นใช้งาน (Local Setup)

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. ตั้งค่าไฟล์ Environment
คัดลอกไฟล์ตัวอย่างเป็น `.env` (มีค่าเริ่มต้นสำหรับ SQLite Dev ให้พร้อมใช้งานแล้ว):
```bash
cp .env.example .env
```
- หากต้องการเชื่อมต่อ External LLM API ให้ระบุ `GEMINI_API_KEY` หรือ `OPENAI_API_KEY` ใน `.env` (อ่านเฉพาะฝั่ง Server เท่านั้น)

### 3. สร้างฐานข้อมูลและเพิ่มข้อมูลตัวอย่าง (Seed)
```bash
npm run db:push
npm run db:seed
```

### 4. รันเซิร์ฟเวอร์พัฒนา
```bash
npm run dev
```
เปิดเบราว์เซอร์ไปที่ `http://localhost:3000`

---

## บัญชีตัวอย่างสำหรับทดสอบ (Demo Accounts)
รหัสผ่านของบัญชีทดสอบทุกบัญชีคือ `LearnMate123!`

| บทบาท | อีเมล | รายละเอียด |
|---|---|---|
| **Student** | `student@learnmate.th` | ผู้เรียนที่มีประวัติการทำ Diagnostic และจุดอ่อนเรื่องพีทาโกรัส |
| **Student (At-Risk)** | `student2@learnmate.th` | ผู้เรียนกลุ่มต้องการความช่วยเหลือ (แสดงใน Teacher Dashboard) |
| **Teacher** | `teacher@learnmate.th` | ครูผู้สอน (สร้างรายวิชา บทเรียน ข้อสอบ และดูผลทั้งห้อง) |
| **Admin** | `admin@learnmate.th` | ผู้ดูแลระบบ (จัดการ Role, สถานะบัญชี และรายวิชา) |

---

## การ Deploy ขึ้น Production (PostgreSQL / Supabase)

1. สร้างโปรเจกต์บน Supabase หรือ PostgreSQL
2. แก้ไข `provider = "postgresql"` ใน `prisma/schema.prisma` และใส่ `DATABASE_URL` ของ PostgreSQL ใน Environment Variables
3. ตั้งค่า `AUTH_SECRET` เป็นคีย์สุ่มความยาวอย่างน้อย 32 ตัวอักษร
4. รันคำสั่ง:
   ```bash
   npx prisma db push
   npm run db:seed
   npm run build
   npm start
   ```
