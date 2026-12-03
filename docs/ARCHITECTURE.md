# LearnMate — System Architecture & Engineering Blueprint

> **LearnMate** คือแพลตฟอร์มการเรียนรู้ด้วย AI (AI-Powered Adaptive EdTech Platform) ที่วิเคราะห์ระดับความรู้ ความเข้าใจ จุดแข็ง จุดอ่อน และพฤติกรรมการเรียนรู้ของผู้เรียน เพื่อสร้างเส้นทางการเรียนรู้เฉพาะบุคคล (Personalized Learning Path) พร้อม AI Tutor ที่สอนแบบ Socratic Method และรองรับภาษาไทยอย่างเป็นธรรมชาติ

---

## 1. System Architecture

### 1.1 High-Level Architecture

```mermaid
flowchart TB
    subgraph Client["Client Layer (Browser / Mobile / Tablet)"]
        UI["Next.js App Router (React + TypeScript + Tailwind CSS)"]
        Charts["Recharts Analytics Visualizations"]
        TutorUI["AI Tutor Floating & Embedded Chat UI"]
    end

    subgraph Server["Application & Security Layer (Next.js Server)"]
        MW["Middleware & Route Protection (RBAC)"]
        AuthAPI["Auth API (/api/auth/*) — JWT HttpOnly + Scrypt"]
        CourseAPI["Courses & Lessons API (/api/courses/*, /api/lessons/*)"]
        QuizAPI["Diagnostic & Quiz Engine API (/api/quizzes/*)"]
        AdaptiveAPI["Personalized Learning Engine (/api/learning-path/*)"]
        TutorAPI["AI Tutor Orchestrator (/api/tutor/*)"]
        AnalyticsAPI["Learning Analytics API (/api/analytics/*)"]
        TeacherAPI["Teacher Management API (/api/teacher/*)"]
        AdminAPI["Admin Management API (/api/admin/*)"]
    end

    subgraph Data["Data & External Services Layer"]
        ORM["Prisma ORM"]
        DB[("Relational DB (SQLite Dev / PostgreSQL & Supabase Prod)")]
        LLM["External LLM API (Gemini / OpenAI) + Built-in Thai Socratic Engine"]
    end

    UI --> MW
    Charts --> AnalyticsAPI
    TutorUI --> TutorAPI
    MW --> AuthAPI & CourseAPI & QuizAPI & AdaptiveAPI & TutorAPI & AnalyticsAPI & TeacherAPI & AdminAPI
    AuthAPI & CourseAPI & QuizAPI & AdaptiveAPI & TutorAPI & AnalyticsAPI & TeacherAPI & AdminAPI --> ORM
    ORM --> DB
    TutorAPI --> LLM
```

### 1.2 Technology Stack Selection

| Layer | Technology | Rationale |
|---|---|---|
| **Framework** | **Next.js 15/16 (App Router) + React + TypeScript** | รองรับทั้ง SSR, Server Components, API Route Handlers และ Type-Safety ครบวงจร |
| **Styling & UI** | **Tailwind CSS + Lucide Icons + Custom Modern EdTech Components** | ออกแบบระบบสี ธีม และ Responsive Layout (Desktop/Tablet/Mobile) ได้รวดเร็ว สะอาดตา |
| **Charts** | **Recharts** | สร้างกราฟ Radar, Bar (Pre-test vs Post-test), Area/Line ความก้าวหน้าได้คมชัดและ Responsive |
| **Backend & Validation** | **Next.js Route Handlers + Zod** | ตรวจสอบ Schema Input ฝั่ง Server ทุก Endpoint พร้อม Error Handling และ RBAC |
| **Database & ORM** | **Prisma ORM (SQLite สำหรับรันทดสอบทันที / PostgreSQL & Supabase สำหรับ Production)** | มี Relational Schema ที่เข้มงวด Query ปลอดภัย ป้องกัน SQL Injection และ Migrate ขึ้น Supabase PostgreSQL ได้ทันที |
| **Authentication & RBAC** | **HttpOnly Signed JWT (`jose`) + Scrypt Password Hashing (+ Optional Supabase Auth Adapter)** | ป้องกัน XSS/CSRF ตรวจสอบ Role (`STUDENT`, `TEACHER`, `ADMIN`) ฝั่ง Server ทุก Request |
| **AI Tutor Engine** | **Server-side Gemini / OpenAI API + Context-Aware Thai Pedagogical Engine** | เก็บ API Key ฝั่ง Server เท่านั้น มี Socratic Guardrail ไม่เฉลยคำตอบระหว่างทำแบบฝึกหัด และทำงานได้จริงแม้ยังไม่ใส่ Key ภายนอก |

### 1.3 Security & RBAC Boundaries
- **Server-Side Session Verification**: ทุก Protected API เรียก `getSessionUser()` และ `requireRole(...)` ก่อนเข้าถึงหรือแก้ไขข้อมูล
- **Data Isolation**:
  - `STUDENT` เข้าถึงได้เฉพาะ Learning Profile, Quiz Attempts, Progress, AI Conversations และ Recommendations ของตนเองเท่านั้น
  - `TEACHER` สร้าง/แก้ไขรายวิชา บทเรียน แบบทดสอบ และดู Analytics ของผู้เรียนได้
  - `ADMIN` จัดการผู้ใช้ เปลี่ยน Role เปิด/ปิดการใช้งานบัญชี และดูแลรายวิชาทั้งระบบได้
- **API Key Protection**: `GEMINI_API_KEY`, `OPENAI_API_KEY`, `AUTH_SECRET` อ่านผ่าน `process.env` ฝั่ง Server เท่านั้น ไม่ส่งไปยัง Client Bundle
- **Input Validation**: ใช้ `zod` ตรวจสอบ Payload ทุก Request และคืน Status Code ที่ชัดเจน (`400`, `401`, `403`, `404`, `500`)

---

## 2. User Flow

### 2.1 Student Onboarding & Adaptive Learning Flow

```mermaid
flowchart TD
    Start(["ผู้เรียนเข้าสู่ LearnMate"]) --> Auth{"มีบัญชีหรือยัง?"}
    Auth -- ยังไม่มี --> Register["สมัครสมาชิก (เลือกบทบาท Student)"]
    Auth -- มีแล้ว --> Login["เข้าสู่ระบบ"]
    Register --> OnboardingCheck{"ตั้งค่า Learning Profile แล้ว?"}
    Login --> OnboardingCheck
    OnboardingCheck -- ยัง --> SelectGoals["เลือก ระดับชั้น + รายวิชา + เป้าหมาย/หัวข้อที่สนใจ"]
    SelectGoals --> Diagnostic["ทำแบบทดสอบวัดพื้นฐาน (Diagnostic Test)"]
    Diagnostic --> Analyze["ระบบวิเคราะห์คะแนนรายหัวข้อ / จุดแข็ง-จุดอ่อน"]
    Analyze --> CreateProfile["สร้าง Learning Profile + คำนวณ Learning Path เฉพาะบุคคล"]
    OnboardingCheck -- แล้ว --> Dashboard["หน้าหลักผู้เรียน (Personalized Dashboard)"]
    CreateProfile --> Dashboard

    Dashboard --> PathItem["เลือกบทเรียนถัดไปตามลำดับที่ระบบแนะนำ"]
    PathItem --> PreTest["ทำแบบทดสอบก่อนเรียน (Pre-Test)"]
    PreTest --> StudyLesson["เรียนบทเรียน (ข้อความ / รูปภาพ / วิดีโอ) + บันทึกเวลาเรียน"]
    StudyLesson <--> AITutor["ถาม-ตอบ AI Tutor (อธิบายหลายระดับ / ตัวอย่างชีวิตจริง / ถามนำ)"]
    StudyLesson --> Practice["ทำแบบฝึกหัดหลายรูปแบบ (ความยากปรับตามความพร้อม)"]
    Practice --> PostTest["ทำแบบทดสอบหลังเรียน (Post-Test)"]
    PostTest --> Engine{"Adaptive Engine ประเมินผล"}
    Engine -- "คะแนน < 60% (ยังไม่เข้าใจ)" --> Remedial["แนะนำบทเรียนซ่อมเสริม + ลดระดับความยาก"]
    Engine -- "คะแนน 60-84% (ผ่านเกณฑ์)" --> NextLesson["ปลดล็อกบทเรียนถัดไป + สะสม XP/Badge"]
    Engine -- "คะแนน >= 85% (เชี่ยวชาญ)" --> Challenge["แนะนำบทเรียน/โจทย์ท้าทายระดับสูง + ทบทวน Spaced Review"]
    Remedial & NextLesson & Challenge --> Analytics["อัปเดต Learning Analytics Dashboard"]
```

### 2.2 Teacher & Admin Flows

```mermaid
flowchart LR
    subgraph Teacher["Teacher Flow"]
        T1["เข้าสู่ Teacher Dashboard"] --> T2["ดูภาพรวมทั้งห้อง & คะแนนเฉลี่ยรายหัวข้อ"]
        T2 --> T3["ตรวจสอบผู้เรียนที่ต้องการความช่วยเหลือ (At-Risk Students)"]
        T3 --> T4["รับคำแนะนำกิจกรรมซ่อมเสริมอัตโนมัติจากระบบ"]
        T1 --> T5["สร้าง/แก้ไข รายวิชา หน่วยการเรียนรู้ และบทเรียน"]
        T5 --> T6["สร้างคลังข้อสอบ (Diagnostic / Pre-Test / Post-Test / Practice)"]
        T2 --> T7["เจาะลึกผลการเรียนรายบุคคล"]
    end

    subgraph Admin["Admin Flow"]
        A1["เข้าสู่ Admin Console"] --> A2["จัดการผู้ใช้งาน (เปลี่ยน Role / เปิด-ปิดบัญชี)"]
        A1 --> A3["จัดการรายวิชาทั้งหมด (เผยแพร่ / ซ่อน / ลบ)"]
        A1 --> A4["ตรวจสอบสถิติระบบและสถานะ AI Engine"]
    end
```

---

## 3. Database Schema (11+ Core Entities)

ฐานข้อมูลออกแบบครอบคลุมทั้ง 11 องค์ประกอบหลักตามข้อกำหนด (และเสริม `Unit` กับ `Achievement` เพื่อรองรับหน่วยการเรียนรู้และระบบความสำเร็จ):

```mermaid
erDiagram
    Role ||--o{ User : "assigned to"
    User ||--o| LearningProfile : "has"
    User ||--o{ Course : "creates (Teacher)"
    User ||--o{ QuizAttempt : "takes"
    User ||--o{ LearningProgress : "tracks"
    User ||--o{ AIConversation : "chats"
    User ||--o{ Recommendation : "receives"
    User ||--o{ UserAchievement : "earns"

    Course ||--o{ Unit : "contains"
    Course ||--o{ LearningObjective : "defines"
    Course ||--o{ Quiz : "has"
    Unit ||--o{ Lesson : "contains"

    Lesson }o--|| LearningObjective : "targets"
    Lesson ||--o{ Quiz : "has pre/post/practice"
    Lesson ||--o{ LearningProgress : "recorded in"
    Lesson ||--o{ AIConversation : "context for"
    Lesson ||--o{ Recommendation : "recommended in"

    Quiz ||--o{ Question : "contains"
    Quiz ||--o{ QuizAttempt : "attempted in"
    LearningObjective ||--o{ Question : "assesses"
    Question ||--o{ QuestionResponse : "answered in"
    QuizAttempt ||--o{ QuestionResponse : "records"

    User {
        string id PK
        string email UK
        string passwordHash
        string fullName
        string roleId FK
        string gradeLevel
        boolean isActive
        datetime createdAt
    }

    Role {
        string id PK
        string name UK "STUDENT | TEACHER | ADMIN"
        string description
    }

    LearningProfile {
        string id PK
        string userId FK
        string gradeLevel
        json preferredSubjects
        json targetTopics
        json strengthTopics
        json weaknessTopics
        string learningPace "SUPPORT | STANDARD | ACCELERATED"
        int totalXp
        int streakDays
        boolean onboardingCompleted
    }

    Course {
        string id PK
        string title
        string slug UK
        string description
        string subject
        string gradeLevel
        string thumbnailUrl
        boolean isPublished
        string creatorId FK
    }

    Unit {
        string id PK
        string courseId FK
        string title
        int orderIndex
    }

    Lesson {
        string id PK
        string unitId FK
        string objectiveId FK
        string title
        string difficulty "BEGINNER | INTERMEDIATE | ADVANCED"
        string contentMarkdown
        string imageUrl
        string videoUrl
        int estimatedMinutes
        int orderIndex
        boolean isRemedial
    }

    LearningObjective {
        string id PK
        string courseId FK
        string code
        string title
        string description
    }

    Quiz {
        string id PK
        string courseId FK
        string lessonId FK
        string title
        string type "DIAGNOSTIC | PRE_TEST | POST_TEST | PRACTICE"
        string difficulty "EASY | MEDIUM | HARD"
        int passingScore
    }

    Question {
        string id PK
        string quizId FK
        string objectiveId FK
        string questionType "MULTIPLE_CHOICE | TRUE_FALSE | FILL_BLANK"
        string prompt
        json options
        string correctAnswer
        string explanation
        string hint
        string difficulty "EASY | MEDIUM | HARD"
    }

    QuizAttempt {
        string id PK
        string userId FK
        string quizId FK
        float scorePercent
        int correctCount
        int totalCount
        int timeSpentSeconds
        json topicBreakdown
        datetime completedAt
    }

    LearningProgress {
        string id PK
        string userId FK
        string lessonId FK
        string status "NOT_STARTED | IN_PROGRESS | COMPLETED | NEEDS_REVIEW"
        int completionPercent
        int timeSpentSeconds
        float preTestScore
        float postTestScore
        int masteryScore
        datetime lastStudiedAt
    }

    AIConversation {
        string id PK
        string userId FK
        string lessonId FK
        string quizId FK
        string difficultyMode "SIMPLE | STANDARD | DEEP"
        boolean isPracticeGuardActive
        json messages
        json detectedMisconceptions
        datetime updatedAt
    }

    Recommendation {
        string id PK
        string userId FK
        string lessonId FK
        string type "REMEDIAL | NEXT_STEP | CHALLENGE | REVIEW"
        string title
        string reason
        int priority
        boolean isDismissed
    }
```

---

## 4. UI Sitemap

```text
/ (Landing Page & Overview)
├── /login                     (เข้าสู่ระบบ + บัญชีทดสอบด่วนตาม Role)
├── /register                  (สมัครสมาชิก Student / Teacher)
├── /onboarding                (เลือก ระดับชั้น + วิชา + หัวข้อ + Diagnostic Test + สรุป Profile)
│
├── /dashboard                 (Student Personalized Dashboard: Learning Path, XP, Next Action, Recommendations)
├── /courses                   (คลังรายวิชาทั้งหมด + ตัวกรองระดับชั้น/วิชา)
│   └── /courses/[id]          (รายละเอียดรายวิชา, หน่วยการเรียนรู้, Pre/Post Progress)
├── /lessons/[id]              (ห้องเรียนแบบ Interactive: เนื้อหา ข้อความ/รูป/วิดีโอ, Pre-Test, Practice, Post-Test, AI Tutor)
├── /analytics                 (Student Learning Analytics: คะแนนรายหัวข้อ, Pre vs Post, จุดแข็ง/จุดอ่อน, เวลาเรียน, คำแนะนำ)
│
├── /teacher                   (Teacher Portal)
│   ├── /teacher               (ภาพรวมทั้งห้อง, At-Risk Students, คำแนะนำกิจกรรมซ่อมเสริม, ผลรายบุคคล)
│   ├── /teacher/courses       (สร้าง/แก้ไข รายวิชา หน่วยการเรียนรู้ บทเรียน)
│   └── /teacher/quizzes       (สร้างและจัดการข้อสอบ Diagnostic / Pre-Test / Post-Test / Practice)
│
└── /admin                     (Admin Console: จัดการ Users, Roles, สถานะบัญชี, รายวิชา, สถิติระบบ)
```

---

## 5. Development Roadmap (Phases 1–7)

| Phase | Scope & Deliverables | Verification Criteria |
|---|---|---|
| **Phase 1: Auth & Users** | ระบบ Register, Login, Logout, Password Hash (`scrypt`), Signed HttpOnly JWT Session, Middleware & Server RBAC (`STUDENT`, `TEACHER`, `ADMIN`) | สมัคร/ล็อกอินได้จริง ป้องกัน Route ตาม Role ฝั่ง Server |
| **Phase 2: Courses & Lessons** | Schema & Seed ข้อมูลรายวิชา หน่วยการเรียนรู้ บทเรียน (ข้อความ/รูป/วิดีโอ) Learning Objectives และ Progress Tracking พร้อมบันทึกเวลาเรียน | เปิดดูรายวิชา เรียนบทเรียน และบันทึกเวลา/ความก้าวหน้าลง DB จริง |
| **Phase 3: Diagnostic Test** | Onboarding เลือกระดับชั้น/วิชา/หัวข้อ + Diagnostic Test พร้อมวิเคราะห์คะแนนราย Learning Objective และสร้าง `LearningProfile` | ทำแบบทดสอบพื้นฐานแล้วเห็นผลวิเคราะห์จุดแข็ง/จุดอ่อนจากคะแนนจริง |
| **Phase 4: Personalized Path** | Adaptive Engine จัดลำดับบทเรียน แนะนำ Remedial (<60%), Next Step (60-84%), Challenge (>=85%), Spaced Review, และปรับระดับความยากแบบฝึกหัดอัตโนมัติ | คะแนนเปลี่ยนแล้วลำดับบทเรียนและ Recommendations อัปเดตจริง |
| **Phase 5: AI Tutor** | AI ผู้ช่วยสอนภาษาไทย อธิบาย 3 ระดับ (เข้าใจง่าย / มาตรฐาน / ลึกซึ้ง) ยกตัวอย่างชีวิตจริง ถามนำแบบ Socratic และ **ไม่เฉลยทันทีระหว่างทำแบบฝึกหัด** พร้อมวิเคราะห์ความเข้าใจผิดและบันทึก DB | สนทนากับ AI ในบทเรียนและขณะทำแบบฝึกหัดได้จริงโดยไม่หลุดเฉลย |
| **Phase 6: Learning Analytics** | Dashboard กราฟ Recharts (Radar/Bar รายหัวข้อ, เปรียบเทียบ Pre-Test vs Post-Test, เวลาเรียน, ทักษะเด่น/ที่ต้องพัฒนา, คำแนะนำครั้งถัดไป, Badges) | กราฟแสดงข้อมูลจริงจาก DB และอัปเดตทันทีหลังทำแบบทดสอบ |
| **Phase 7: Teacher & Admin** | Teacher Dashboard (ภาพรวมห้อง, รายบุคคล, ผู้เรียนที่ต้องการความช่วยเหลือ, คำแนะนำซ่อมเสริม, CRUD บทเรียน/ข้อสอบ) + Admin Console | ครูสร้างบทเรียน/ข้อสอบใหม่แล้วผู้เรียนเห็นและทำได้ทันที |
