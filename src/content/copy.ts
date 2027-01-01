import type { Localized } from "../i18n";
const L = (en: string, ar: string): Localized => ({ en, ar });

export const activities = [
  {
    id: "learn",
    title: L("Courses & workshops", "الدورات وورش العمل"),
    body: L(
      "Structured, hands-on learning led by students and instructors.",
      "تعلّم منظّم وتطبيقي يقوده الطلاب والمدربون.",
    ),
  },
  {
    id: "research",
    title: L("Research circles", "حلقات البحث"),
    body: L(
      "Reading, discussing and questioning research together.",
      "نقرأ الأبحاث ونناقشها ونطرح الأسئلة معًا.",
    ),
  },
  {
    id: "build",
    title: L("Projects & building", "المشاريع والبناء"),
    body: L(
      "Small teams turning ideas into working prototypes.",
      "فرق صغيرة تحوّل الأفكار إلى نماذج تعمل.",
    ),
  },
  {
    id: "connect",
    title: L("Talks & meetups", "المحاضرات واللقاءات"),
    body: L(
      "Open sessions that connect students with new ideas and people.",
      "جلسات مفتوحة تربط الطلاب بأفكار وأشخاص جدد.",
    ),
  },
] as const;

export const beliefs = [
  L("Knowledge grows when it is shared.", "المعرفة تنمو حين نتشاركها."),
  L("The best way to learn is to build.", "أفضل طريقة للتعلّم هي البناء."),
  L("Good questions matter more than quick answers.", "السؤال الجيد أهم من الإجابة السريعة."),
];

export const values = [
  {
    title: L("Curiosity", "الفضول العلمي"),
    body: L(
      "We follow questions further than the syllabus.",
      "نتتبّع الأسئلة إلى ما هو أبعد من المنهج.",
    ),
  },
  {
    title: L("Integrity", "النزاهة"),
    body: L(
      "We credit sources, report honestly and protect people’s data.",
      "ننسب الفضل لأصحابه، ونعرض النتائج بأمانة، ونحمي بيانات الناس.",
    ),
  },
  {
    title: L("Collaboration", "التعاون"),
    body: L("We learn faster together than alone.", "نتعلّم معًا أسرع مما نتعلّم منفردين."),
  },
  {
    title: L("Open knowledge", "إتاحة المعرفة"),
    body: L(
      "We make what we learn available to the next student.",
      "نجعل ما نتعلّمه متاحًا للطالب التالي.",
    ),
  },
];

export const academicYears = [
  { value: "1", label: L("First year", "السنة الأولى") },
  { value: "2", label: L("Second year", "السنة الثانية") },
  { value: "3", label: L("Third year", "السنة الثالثة") },
  { value: "4", label: L("Fourth year", "السنة الرابعة") },
  { value: "graduate", label: L("Graduate", "خريج") },
];
