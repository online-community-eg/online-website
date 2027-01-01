"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle, ShieldCheck, Trash2 } from "lucide-react";
import {
  EMPTY_INSTRUCTOR_DRAFT,
  INSTRUCTOR_ACADEMIC_STATUS_OPTIONS,
  INSTRUCTOR_DELIVERY_MODE_OPTIONS,
  INSTRUCTOR_DEPARTMENT_OPTIONS,
  INSTRUCTOR_FACULTY_OPTIONS,
  INSTRUCTOR_UNIVERSITY_OPTIONS,
  INSTRUCTOR_WEEKLY_COMMITMENT_OPTIONS,
  INSTRUCTOR_YES_NO_OPTIONS,
  isValidInstructorEmail,
  isValidInstructorWhatsapp,
  normalizeInstructorDigits,
  normalizeInstructorWebUrl,
  type InstructorDraftValues,
} from "../../shared/instructor-application";
import { formatDate, formatNumber, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import { useResource } from "../lib/useResource";
import { fetchCommittees, type CommitteeTrack } from "../services/committees";
import {
  InstructorApplicationSubmitError,
  submitInstructorApplication,
} from "../services/instructor-application";
import { ButtonLink, ErrorState } from "../components/ui";
import { RadioGroup, SearchableSelect, type ChoiceOption } from "./controls";
import {
  clearInstructorDraft,
  loadInstructorDraft,
  saveInstructorDraft,
} from "./instructor-draft";
import {
  Consent,
  FileUpload,
  Stepper,
  TextAreaField,
  TextField,
  type UploadError,
} from "./fields";

type FormErrors = Partial<Record<keyof InstructorDraftValues | "cv" | "dataConsent", string>>;

const facultyLabelsAr: Record<(typeof INSTRUCTOR_FACULTY_OPTIONS)[number], string> = {
  "Faculty of Computers and Artificial Intelligence": "كلية الحاسبات والذكاء الاصطناعي",
  "Faculty of Engineering": "كلية الهندسة",
  "Faculty of Science": "كلية العلوم",
  Other: "أخرى",
};

const universityLabelsAr: Record<(typeof INSTRUCTOR_UNIVERSITY_OPTIONS)[number], string> = {
  "Capital University": "جامعة العاصمة",
  "Helwan National University": "جامعة حلوان الأهلية",
  "Cairo University": "جامعة القاهرة",
  "Ain Shams University": "جامعة عين شمس",
  Other: "أخرى",
};

const academicLabelsAr: Record<(typeof INSTRUCTOR_ACADEMIC_STATUS_OPTIONS)[number], string> = {
  "Level 1": "المستوى الأول",
  "Level 2": "المستوى الثاني",
  "Level 3": "المستوى الثالث",
  "Level 4": "المستوى الرابع",
  Graduate: "خريج",
};

const departmentLabelsAr: Record<(typeof INSTRUCTOR_DEPARTMENT_OPTIONS)[number], string> = {
  "Computer Science (CS)": "علوم الحاسب (CS)",
  "Artificial Intelligence (AI)": "الذكاء الاصطناعي (AI)",
  "Information Systems (IS)": "نظم المعلومات (IS)",
  "Information Technology (IT)": "تكنولوجيا المعلومات (IT)",
  "Software Engineering (SE)": "هندسة البرمجيات (SE)",
  Other: "أخرى",
};

const yesNoLabelsAr: Record<(typeof INSTRUCTOR_YES_NO_OPTIONS)[number], string> = {
  Yes: "نعم",
  No: "لا",
};

const deliveryLabelsAr: Record<(typeof INSTRUCTOR_DELIVERY_MODE_OPTIONS)[number], string> = {
  Online: "أونلاين",
  "Offline (On Workspace's)": "حضوري (في مساحات العمل)",
  "Both / Hybrid": "مختلط (حضوري وأونلاين)",
};

const commitmentLabelsAr: Record<(typeof INSTRUCTOR_WEEKLY_COMMITMENT_OPTIONS)[number], string> = {
  "2–4 hours/week": "٢–٤ ساعات أسبوعيًا",
  "4–6 hours/week": "٤–٦ ساعات أسبوعيًا",
  "6+ hours/week": "أكثر من ٦ ساعات أسبوعيًا",
};

function toOptions<T extends string>(
  values: readonly T[],
  arMap: Record<T, string>,
  lang: "en" | "ar",
): ChoiceOption[] {
  return values.map((value) => ({ value, label: lang === "ar" ? arMap[value] : value }));
}

/** Standalone, multi-step instructor application with a private CV submission flow. */
export default function InstructorApplicationForm() {
  const t = useT();
  const { lang } = useLang();
  const trackResource = useResource<CommitteeTrack[]>(
    (signal) => fetchCommittees(lang, "instructor", signal),
    [lang],
  );
  const trackOptions =
    trackResource.status === "ready"
      ? trackResource.data.map((track) => ({ value: track.id, label: track.name }))
      : [];
  const availableTracks = trackResource.status === "ready" ? trackResource.data : undefined;
  const isOtherTrack = (id: string) =>
    trackResource.status === "ready" &&
    trackResource.data.some((track) => track.id === id && track.name === "Other");
  const steps = [
    {
      label: t("Contact", "التواصل"),
      title: t("Identity & contact", "الهوية والتواصل"),
      description: t(
        "Share your name and the best ways to reach you.",
        "أدخل اسمك ووسائل التواصل المناسبة.",
      ),
    },
    {
      label: t("Education", "الدراسة"),
      title: t("Academic background", "الخلفية الأكاديمية"),
      description: t(
        "Tell us about your university, faculty, and academic experience.",
        "أخبرنا عن جامعتك وكليتك وخلفيتك الأكاديمية.",
      ),
    },
    {
      label: t("Links & CV", "الروابط والسيرة الذاتية"),
      title: t("Professional links & CV", "الروابط المهنية والسيرة الذاتية"),
      description: t(
        "Add your professional links and upload your CV as a PDF.",
        "أضف روابطك المهنية وأرفق سيرتك الذاتية بصيغة PDF.",
      ),
    },
    {
      label: t("Expertise", "الخبرة"),
      title: t("Expertise & technical portfolio", "الخبرة والمشاريع التقنية"),
      description: t(
        "Describe the technical track and tools you can teach.",
        "عرّفنا بالمسار التقني والأدوات التي يمكنك تدريسها.",
      ),
    },
    {
      label: t("Teaching", "التدريس"),
      title: t("Teaching experience & commitment", "خبرة التدريس والالتزام الأسبوعي"),
      description: t(
        "Share your teaching experience, preferred format, and availability.",
        "أخبرنا عن خبرتك في التدريس والطريقة المفضلة والوقت المتاح.",
      ),
    },
    {
      label: t("Consent", "الموافقة"),
      title: t("Review & consent", "المراجعة والموافقة"),
      description: t(
        "Confirm how your information will be used before submitting.",
        "أكّد كيفية استخدام معلوماتك قبل إرسال الطلب.",
      ),
    },
  ];
  const stepFields: (keyof FormErrors)[][] = [
    ["firstName", "lastName", "whatsappNumber", "email"],
    [
      "faculty",
      "facultyOther",
      "university",
      "universityOther",
      "academicStatus",
      "department",
      "departmentOther",
    ],
    ["linkedinProfile", "github", "portfolio", "cv"],
    ["primaryTrack", "primaryTrackOther", "coreTechStack", "topProjects", "additionalComments"],
    ["previousTeaching", "teachingDetails", "deliveryMode", "weeklyCommitment"],
    ["dataConsent"],
  ];

  const [boot] = useState(() => loadInstructorDraft());
  const [values, setValues] = useState<InstructorDraftValues>(() =>
    boot ? boot.values : { ...EMPTY_INSTRUCTOR_DRAFT },
  );
  const [cv, setCv] = useState<File | null>(null);
  const [cvProblem, setCvProblem] = useState<UploadError | null>(null);
  const [dataConsent, setDataConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(() => boot?.savedAt ?? null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [phase, setPhase] = useState<"idle" | "submitting" | "failed">("idle");
  const [errorReason, setErrorReason] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const receiptRef = useRef<HTMLHeadingElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusFieldRef = useRef<keyof FormErrors | null>(null);
  const focusHeadingRef = useRef(false);
  const isFirstSave = useRef(true);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!availableTracks) return;
    const availableIds = new Set(availableTracks.map((track) => track.id));
    setValues((current) =>
      current.primaryTrack && !availableIds.has(current.primaryTrack)
        ? { ...current, primaryTrack: "", primaryTrackOther: "" }
        : current,
    );
  }, [availableTracks]);

  useEffect(() => {
    if (reference) return;
    if (isFirstSave.current) {
      isFirstSave.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const ts = saveInstructorDraft(values);
      if (ts) setSavedAt(ts);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [values, reference]);

  useEffect(() => {
    if (reference) receiptRef.current?.focus();
  }, [reference]);

  useEffect(() => {
    if (focusFieldRef.current) {
      const field = focusFieldRef.current;
      focusFieldRef.current = null;
      document
        .getElementById(field === "dataConsent" ? "consent" : `instructor-${field}`)
        ?.focus();
    } else if (focusHeadingRef.current) {
      focusHeadingRef.current = false;
      stepHeadingRef.current?.focus();
    }
  }, [step]);

  function updateField<K extends keyof InstructorDraftValues>(key: K, next: string) {
    setValues((prev) => {
      const updated = { ...prev, [key]: next };
      if (key === "faculty" && next !== "Other") updated.facultyOther = "";
      if (key === "university" && next !== "Other") updated.universityOther = "";
      if (key === "department" && next !== "Other") updated.departmentOther = "";
      if (key === "primaryTrack" && !isOtherTrack(next)) updated.primaryTrackOther = "";
      if (key === "previousTeaching" && next !== "Yes") updated.teachingDetails = "";
      return updated;
    });
    setErrors((prev) => {
      const nextErrs = { ...prev, [key]: undefined };
      if (key === "faculty" && next !== "Other") nextErrs.facultyOther = undefined;
      if (key === "university" && next !== "Other") nextErrs.universityOther = undefined;
      if (key === "department" && next !== "Other") nextErrs.departmentOther = undefined;
      if (key === "primaryTrack" && !isOtherTrack(next)) nextErrs.primaryTrackOther = undefined;
      if (key === "previousTeaching" && next !== "Yes") nextErrs.teachingDetails = undefined;
      return nextErrs;
    });
  }

  function validate(): FormErrors {
    const found: FormErrors = {};
    const req = t("This field is required.", "هذا الحقل مطلوب.");
    const otherReq = t("Please specify your choice.", "يرجى تحديد اختيارك.");

    if (values.firstName.trim().length < 2) {
      found.firstName = t("Enter your first name.", "أدخل اسمك الأول.");
    }
    if (values.lastName.trim().length < 2) {
      found.lastName = t("Enter your last name.", "أدخل اسم العائلة.");
    }
    if (!isValidInstructorWhatsapp(values.whatsappNumber)) {
      found.whatsappNumber = t(
        "Enter a valid WhatsApp number (8–15 digits).",
        "أدخل رقم واتساب صحيحًا من ٨ إلى ١٥ رقمًا.",
      );
    }
    if (!isValidInstructorEmail(values.email)) {
      found.email = t(
        "Enter a valid email address, like name@example.com.",
        "أدخل بريدًا إلكترونيًا صحيحًا مثل name@example.com.",
      );
    }
    if (!values.faculty) found.faculty = req;
    else if (values.faculty === "Other" && values.facultyOther.trim().length < 2) {
      found.facultyOther = otherReq;
    }
    if (!values.university) found.university = req;
    else if (values.university === "Other" && values.universityOther.trim().length < 2) {
      found.universityOther = otherReq;
    }
    if (!values.academicStatus) found.academicStatus = req;
    if (!values.department) found.department = req;
    else if (values.department === "Other" && values.departmentOther.trim().length < 2) {
      found.departmentOther = otherReq;
    }
    if (!normalizeInstructorWebUrl(values.linkedinProfile)) {
      found.linkedinProfile = t(
        "Enter a valid LinkedIn URL (e.g. https://linkedin.com/in/your-profile).",
        "أدخل رابط LinkedIn صحيحًا.",
      );
    }
    if (values.github.trim() && !normalizeInstructorWebUrl(values.github)) {
      found.github = t("Enter a valid GitHub URL.", "أدخل رابط GitHub صحيحًا.");
    }
    if (values.portfolio.trim() && !normalizeInstructorWebUrl(values.portfolio)) {
      found.portfolio = t("Enter a valid website URL.", "أدخل رابط موقع إلكتروني صحيحًا.");
    }
    if (!cv) {
      found.cv =
        cvProblem === "size"
          ? t("That file is larger than 5 MB.", "حجم الملف أكبر من ٥ ميغابايت.")
          : cvProblem === "type"
            ? t("Choose a valid .pdf file.", "اختر ملف PDF صالحًا.")
            : t("Attach your CV as a PDF.", "أرفق سيرتك الذاتية بصيغة PDF.");
    }
    const selectedTrack =
      trackResource.status === "ready"
        ? trackResource.data.find((track) => track.id === values.primaryTrack)
        : undefined;
    if (trackResource.status !== "ready" || trackResource.data.length === 0) {
      found.primaryTrack = t(
        "Committee tracks are unavailable. Retry loading them before continuing.",
        "مسارات اللجان غير متاحة. أعد تحميلها قبل المتابعة.",
      );
    } else if (!selectedTrack) found.primaryTrack = req;
    else if (selectedTrack.name === "Other" && values.primaryTrackOther.trim().length < 2) {
      found.primaryTrackOther = otherReq;
    }
    if (values.coreTechStack.trim().length < 2) {
      found.coreTechStack = t(
        "List the languages, frameworks, libraries, or tools you actually teach and use.",
        "اذكر اللغات والأطر والمكتبات أو الأدوات التي تستخدمها وتدرّسها فعليًا.",
      );
    }
    if (!values.previousTeaching) found.previousTeaching = req;
    if (!values.deliveryMode) found.deliveryMode = req;
    if (!values.weeklyCommitment) found.weeklyCommitment = req;
    if (!dataConsent) {
      found.dataConsent = t(
        "Please confirm consent so ONLINE Academy can review your application.",
        "يرجى تأكيد الموافقة لنتمكن من مراجعة طلب التدريب.",
      );
    }
    return found;
  }

  function nextStep() {
    const found = validate();
    const currentFields = stepFields[step];
    const currentErrors: FormErrors = {};
    for (const key of currentFields) currentErrors[key] = found[key];
    setErrors((prev) => ({ ...prev, ...currentErrors }));

    const firstError = currentFields.find((key) => currentErrors[key]);
    if (firstError) {
      document
        .getElementById(firstError === "dataConsent" ? "consent" : `instructor-${firstError}`)
        ?.focus();
      return;
    }

    focusHeadingRef.current = true;
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    if (step < steps.length - 1) {
      nextStep();
      return;
    }

    const found = validate();
    setErrors(found);
    const firstKey = (Object.keys(found) as (keyof FormErrors)[])[0];
    if (firstKey) {
      const invalidStep = stepFields.findIndex((fields) => fields.includes(firstKey));
      if (invalidStep >= 0 && invalidStep !== step) {
        focusFieldRef.current = firstKey;
        setStep(invalidStep);
      } else {
        document
          .getElementById(firstKey === "dataConsent" ? "consent" : `instructor-${firstKey}`)
          ?.focus();
      }
      return;
    }

    submittingRef.current = true;
    setPhase("submitting");
    setErrorReason(null);
    setErrorMessage(null);
    try {
      const receipt = await submitInstructorApplication({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        whatsappNumber: normalizeInstructorDigits(values.whatsappNumber.trim()),
        email: values.email.trim(),
        faculty: values.faculty,
        facultyOther: values.faculty === "Other" ? values.facultyOther.trim() : "",
        university: values.university,
        universityOther: values.university === "Other" ? values.universityOther.trim() : "",
        academicStatus: values.academicStatus,
        department: values.department,
        departmentOther: values.department === "Other" ? values.departmentOther.trim() : "",
        linkedinProfile:
          normalizeInstructorWebUrl(values.linkedinProfile) ?? values.linkedinProfile.trim(),
        github: values.github.trim()
          ? (normalizeInstructorWebUrl(values.github) ?? values.github.trim())
          : "",
        portfolio: values.portfolio.trim()
          ? (normalizeInstructorWebUrl(values.portfolio) ?? values.portfolio.trim())
          : "",
        primaryTrack: values.primaryTrack,
        primaryTrackOther: isOtherTrack(values.primaryTrack) ? values.primaryTrackOther.trim() : "",
        coreTechStack: values.coreTechStack.trim(),
        topProjects: values.topProjects.trim(),
        additionalComments: values.additionalComments.trim(),
        previousTeaching: values.previousTeaching,
        teachingDetails: values.previousTeaching === "Yes" ? values.teachingDetails.trim() : "",
        deliveryMode: values.deliveryMode,
        weeklyCommitment: values.weeklyCommitment,
        cv: cv as File,
        dataConsent: true,
        website: honeypot,
      });
      clearInstructorDraft();
      setSavedAt(null);
      setValues({ ...EMPTY_INSTRUCTOR_DRAFT });
      setCv(null);
      setCvProblem(null);
      setDataConsent(false);
      setHoneypot("");
      setErrors({});
      setStep(0);
      setReference(receipt.reference);
      setPhase("idle");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setPhase("failed");
      if (err instanceof InstructorApplicationSubmitError) {
        setErrorReason(err.reason);
        setErrorMessage(err.serverMessage ?? null);
      } else {
        setErrorReason("unavailable");
      }
    } finally {
      submittingRef.current = false;
    }
  }

  function handleClearDraft() {
    clearInstructorDraft();
    setSavedAt(null);
    setValues({ ...EMPTY_INSTRUCTOR_DRAFT });
    setCv(null);
    setCvProblem(null);
    setDataConsent(false);
    setErrors({});
    setStep(0);
  }

  if (reference) {
    return (
      <div className="form-card receipt" role="status">
        <span className="receipt-icon">
          <CircleCheck size={34} aria-hidden />
        </span>
        <h2 ref={receiptRef} tabIndex={-1}>
          {t("Instructor application received", "تم استلام طلب التدريب")}
        </h2>
        <dl className="receipt-list">
          <div>
            <dt>{t("Reference", "الرقم المرجعي")}</dt>
            <dd dir="ltr">{reference}</dd>
          </div>
        </dl>
        <p>
          {t(
            "Keep this reference. Your application has entered the private instructor review workflow and will never be published automatically.",
            "احتفظ بهذا الرقم. دخل طلبك مرحلة المراجعة الخاصة بالمدربين ولن يُنشر تلقائيًا.",
          )}
        </p>
        <div className="hero-actions">
          <ButtonLink to={href("instructors")}>{t("View instructors", "عرض المدربين")}</ButtonLink>
          <button type="button" className="btn btn-secondary" onClick={() => setReference(null)}>
            {t("Submit another instructor application", "إرسال طلب تدريب آخر")}
          </button>
        </div>
      </div>
    );
  }

  const busy = phase === "submitting";

  return (
    <div className="form-card recruitment-form-card application-step-form-card">
      {savedAt && (
        <div className="draft-bar" role="status">
          <span>
            {t("Instructor draft saved locally", "تم حفظ مسودة المدرب محليًا")} ·{" "}
            {formatDate(new Date(savedAt).toISOString(), lang, {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </span>
          <button type="button" className="draft-clear" onClick={handleClearDraft}>
            <Trash2 size={14} aria-hidden />
            {t("Clear draft", "مسح المسودة")}
          </button>
        </div>
      )}

      <form noValidate onSubmit={handleSubmit} aria-busy={busy}>
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="instructor-website">Website</label>
          <input
            id="instructor-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <Stepper steps={steps.map(({ label }) => label)} current={step} />
        <div className="recruitment-step-heading">
          <span className="form-step-count">
            {t("Step", "الخطوة")} {formatNumber(step + 1, lang)} {t("of", "من")}{" "}
            {formatNumber(steps.length, lang)}
          </span>
          <h2
            ref={stepHeadingRef}
            id="instructor-step-title"
            className="form-step-title"
            tabIndex={-1}
          >
            {steps[step].title}
          </h2>
          <p>{steps[step].description}</p>
        </div>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 0}
          aria-labelledby="instructor-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">01</span>
            {t("Identity & contact", "الهوية والتواصل")}
          </legend>
          <div className="form-fields">
            <TextField
              id="instructor-firstName"
              label={t("First Name", "الاسم الأول")}
              autoComplete="given-name"
              value={values.firstName}
              onChange={(v) => updateField("firstName", v)}
              error={errors.firstName}
            />
            <TextField
              id="instructor-lastName"
              label={t("Last Name", "اسم العائلة")}
              autoComplete="family-name"
              value={values.lastName}
              onChange={(v) => updateField("lastName", v)}
              error={errors.lastName}
            />
            <TextField
              id="instructor-whatsappNumber"
              label={t("WhatsApp Number", "رقم الواتساب")}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              ltr
              placeholder="+20 1XX XXX XXXX"
              value={values.whatsappNumber}
              onChange={(v) => updateField("whatsappNumber", v)}
              error={errors.whatsappNumber}
            />
            <TextField
              id="instructor-email"
              label={t("Email Address", "البريد الإلكتروني")}
              type="email"
              inputMode="email"
              autoComplete="email"
              ltr
              value={values.email}
              onChange={(v) => updateField("email", v)}
              error={errors.email}
            />
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 1}
          aria-labelledby="instructor-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">02</span>
            {t("Academic background", "الخلفية الأكاديمية")}
          </legend>
          <div className="form-fields form-fields-single">
            <RadioGroup
              id="instructor-faculty"
              name="instructor-faculty"
              legend={t("Faculty", "الكلية")}
              options={toOptions(INSTRUCTOR_FACULTY_OPTIONS, facultyLabelsAr, lang)}
              value={values.faculty}
              onChange={(v) => updateField("faculty", v)}
              error={errors.faculty}
            />
            {values.faculty === "Other" && (
              <div className="conditional-field">
                <TextField
                  id="instructor-facultyOther"
                  label={t("Specify your faculty", "حدّد كليتك")}
                  value={values.facultyOther}
                  onChange={(v) => updateField("facultyOther", v)}
                  error={errors.facultyOther}
                />
              </div>
            )}

            <RadioGroup
              id="instructor-university"
              name="instructor-university"
              legend={t("University", "الجامعة")}
              options={toOptions(INSTRUCTOR_UNIVERSITY_OPTIONS, universityLabelsAr, lang)}
              value={values.university}
              onChange={(v) => updateField("university", v)}
              error={errors.university}
            />
            {values.university === "Other" && (
              <div className="conditional-field">
                <TextField
                  id="instructor-universityOther"
                  label={t("Specify your university", "حدّد جامعتك")}
                  value={values.universityOther}
                  onChange={(v) => updateField("universityOther", v)}
                  error={errors.universityOther}
                />
              </div>
            )}

            <RadioGroup
              id="instructor-academicStatus"
              name="instructor-academicStatus"
              legend={t("Academic Status / Year", "الحالة / السنة الدراسية")}
              options={toOptions(INSTRUCTOR_ACADEMIC_STATUS_OPTIONS, academicLabelsAr, lang)}
              value={values.academicStatus}
              onChange={(v) => updateField("academicStatus", v)}
              error={errors.academicStatus}
              compact
            />

            <RadioGroup
              id="instructor-department"
              name="instructor-department"
              legend={t("Department / Major", "القسم / التخصص")}
              options={toOptions(INSTRUCTOR_DEPARTMENT_OPTIONS, departmentLabelsAr, lang)}
              value={values.department}
              onChange={(v) => updateField("department", v)}
              error={errors.department}
            />
            {values.department === "Other" && (
              <div className="conditional-field">
                <TextField
                  id="instructor-departmentOther"
                  label={t("Specify your department / major", "حدّد قسمك أو تخصصك")}
                  value={values.departmentOther}
                  onChange={(v) => updateField("departmentOther", v)}
                  error={errors.departmentOther}
                />
              </div>
            )}
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 2}
          aria-labelledby="instructor-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">03</span>
            {t("Professional links & CV", "الروابط المهنية والسيرة الذاتية")}
          </legend>
          <div className="form-fields">
            <TextField
              id="instructor-linkedinProfile"
              label={t("LinkedIn Profile", "رابط LinkedIn")}
              type="url"
              inputMode="url"
              ltr
              placeholder="https://linkedin.com/in/..."
              value={values.linkedinProfile}
              onChange={(v) => updateField("linkedinProfile", v)}
              error={errors.linkedinProfile}
            />
            <TextField
              id="instructor-github"
              label={t("GitHub", "GitHub")}
              optional
              type="url"
              inputMode="url"
              ltr
              placeholder="https://github.com/..."
              value={values.github}
              onChange={(v) => updateField("github", v)}
              error={errors.github}
            />
            <TextField
              id="instructor-portfolio"
              label={t("Portfolio / Personal Website", "معرض الأعمال / الموقع الشخصي")}
              optional
              type="url"
              inputMode="url"
              ltr
              placeholder="https://..."
              value={values.portfolio}
              onChange={(v) => updateField("portfolio", v)}
              error={errors.portfolio}
            />
            <FileUpload
              id="instructor-cv"
              label={t("Resume / CV Upload", "رفع السيرة الذاتية (PDF)")}
              value={cv}
              error={errors.cv}
              onChange={(file, problem) => {
                setCv(file);
                setCvProblem(problem ?? null);
                setErrors((prev) => ({
                  ...prev,
                  cv:
                    problem === "size"
                      ? t("That file is larger than 5 MB.", "حجم الملف أكبر من ٥ ميغابايت.")
                      : problem === "type"
                        ? t("Choose a valid .pdf file.", "اختر ملف PDF صالحًا.")
                        : undefined,
                }));
              }}
            />
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 3}
          aria-labelledby="instructor-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">04</span>
            {t("Expertise & technical portfolio", "الخبرة والمشاريع التقنية")}
          </legend>
          <div className="form-fields form-fields-single">
            <SearchableSelect
              id="instructor-primaryTrack"
              label={t("Primary Track Applying For", "المسار الأساسي الذي تتقدّم لتدريسه")}
              hint={t(
                "Choose from ONLINE’s current committees and tracks.",
                "اختر من لجان ومسارات ONLINE الحالية.",
              )}
              placeholder={
                trackResource.status === "loading"
                  ? t("Loading committee tracks…", "جارٍ تحميل مسارات اللجان…")
                  : t("Select your primary track", "اختر مسارك الأساسي")
              }
              searchPlaceholder={t("Search tracks…", "ابحث في المسارات…")}
              options={trackOptions}
              value={values.primaryTrack}
              onChange={(v) => updateField("primaryTrack", v)}
              error={errors.primaryTrack}
              disabled={trackResource.status !== "ready" || trackOptions.length === 0}
            />
            {trackResource.status === "error" && <ErrorState onRetry={trackResource.retry} />}
            {trackResource.status === "ready" && trackOptions.length === 0 && (
              <p className="field-hint" role="status">
                {t("No committee tracks are available right now.", "لا توجد مسارات لجان متاحة حاليًا.")}
              </p>
            )}
            {isOtherTrack(values.primaryTrack) && (
              <div className="conditional-field">
                <TextField
                  id="instructor-primaryTrackOther"
                  label={t("Specify your primary track", "حدّد المسار الأساسي")}
                  value={values.primaryTrackOther}
                  onChange={(v) => updateField("primaryTrackOther", v)}
                  error={errors.primaryTrackOther}
                />
              </div>
            )}

            <TextAreaField
              id="instructor-coreTechStack"
              label={t("Core Tech Stack & Tools", "التقنيات والأدوات الأساسية")}
              maxLength={2000}
              value={values.coreTechStack}
              onChange={(v) => updateField("coreTechStack", v)}
              error={errors.coreTechStack}
            />
            <TextAreaField
              id="instructor-topProjects"
              label={t("Top 1–2 Projects", "أفضل مشروع أو مشروعين")}
              optional
              maxLength={2000}
              value={values.topProjects}
              onChange={(v) => updateField("topProjects", v)}
              error={errors.topProjects}
            />
            <TextAreaField
              id="instructor-additionalComments"
              label={t("Additional Comments", "ملاحظات إضافية")}
              optional
              maxLength={2000}
              value={values.additionalComments}
              onChange={(v) => updateField("additionalComments", v)}
              error={errors.additionalComments}
            />
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 4}
          aria-labelledby="instructor-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">05</span>
            {t("Teaching experience & commitment", "خبرة التدريس والالتزام الأسبوعي")}
          </legend>
          <div className="form-fields form-fields-single">
            <RadioGroup
              id="instructor-previousTeaching"
              name="instructor-previousTeaching"
              legend={t(
                "Previous Teaching or Mentoring Experience",
                "هل لديك خبرة سابقة في التدريس أو الإرشاد؟",
              )}
              options={toOptions(INSTRUCTOR_YES_NO_OPTIONS, yesNoLabelsAr, lang)}
              value={values.previousTeaching}
              onChange={(v) => updateField("previousTeaching", v)}
              error={errors.previousTeaching}
              compact
            />
            {values.previousTeaching === "Yes" && (
              <div className="conditional-field">
                <TextAreaField
                  id="instructor-teachingDetails"
                  label={t(
                    "If Yes, briefly describe your teaching experience",
                    "إذا كانت الإجابة نعم، صف خبرتك في التدريس بإيجاز",
                  )}
                  optional
                  maxLength={2000}
                  value={values.teachingDetails}
                  onChange={(v) => updateField("teachingDetails", v)}
                  error={errors.teachingDetails}
                />
              </div>
            )}

            <RadioGroup
              id="instructor-deliveryMode"
              name="instructor-deliveryMode"
              legend={t("Preferred Session Delivery Mode", "طريقة تقديم الجلسات المفضّلة")}
              options={toOptions(INSTRUCTOR_DELIVERY_MODE_OPTIONS, deliveryLabelsAr, lang)}
              value={values.deliveryMode}
              onChange={(v) => updateField("deliveryMode", v)}
              error={errors.deliveryMode}
            />

            <RadioGroup
              id="instructor-weeklyCommitment"
              name="instructor-weeklyCommitment"
              legend={t("Weekly Time Commitment", "الالتزام الزمني الأسبوعي")}
              options={toOptions(INSTRUCTOR_WEEKLY_COMMITMENT_OPTIONS, commitmentLabelsAr, lang)}
              value={values.weeklyCommitment}
              onChange={(v) => updateField("weeklyCommitment", v)}
              error={errors.weeklyCommitment}
              compact
            />
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 5}
          aria-labelledby="instructor-step-title"
        >
          <legend className="sr-only">
            <span className="eyebrow-index">06</span>
            {t("Consent & submit", "الموافقة والإرسال")}
          </legend>
          <Consent
            checked={dataConsent}
            purpose={t("review my instructor application", "مراجعة طلبي للتدريب")}
            error={errors.dataConsent}
            onChange={(checked) => {
              setDataConsent(checked);
              setErrors((prev) => ({ ...prev, dataConsent: undefined }));
            }}
          />
        </fieldset>

        {phase === "failed" && (
          <div className="form-alert" role="alert">
            <CircleAlert size={20} aria-hidden />
            <p>
              {errorReason === "rate_limited"
                ? t(
                    "Too many requests were sent. Please wait a moment and try again.",
                    "تم إرسال عدد كبير من الطلبات. انتظر قليلًا ثم أعد المحاولة.",
                  )
                : errorReason === "duplicate"
                  ? t(
                      "A similar instructor application was just submitted. Please wait a moment.",
                      "تم إرسال طلب تدريب مشابه للتو. انتظر قليلًا قبل إعادة المحاولة.",
                    )
                  : errorReason === "access_denied"
                    ? t(
                        "CV upload permissions are not enabled on the server yet. Your draft is saved locally.",
                        "صلاحيات رفع السيرة الذاتية غير مفعّلة على الخادم بعد. مسودتك محفوظة محليًا.",
                      )
                    : errorMessage ||
                      t(
                        "We couldn’t submit your instructor application right now. Your draft is saved locally.",
                        "تعذّر إرسال طلب التدريب حاليًا. مسودتك محفوظة محليًا.",
                      )}
            </p>
          </div>
        )}

        <div className="form-nav">
          {step > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy}
              onClick={() => {
                focusHeadingRef.current = true;
                setStep((current) => Math.max(current - 1, 0));
              }}
            >
              {t("Back", "رجوع")}
            </button>
          )}
          {step < steps.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary form-next"
              disabled={busy}
              onClick={nextStep}
            >
              {t("Continue", "متابعة")}
            </button>
          ) : (
            <button type="submit" className="btn btn-primary form-next" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle className="spin" size={18} aria-hidden />
                  <span>{t("Submitting…", "جارٍ الإرسال…")}</span>
                </>
              ) : (
                <span>{t("Submit instructor application", "إرسال طلب التدريب")}</span>
              )}
            </button>
          )}
        </div>

        <p className="form-privacy">
          <ShieldCheck size={16} aria-hidden />
          {t(
            "Instructor text drafts save locally for 7 days. Your CV and consent are never persisted in browser storage.",
            "تُحفظ مسودات المدربين محليًا لمدة ٧ أيام. لا تُحفظ السيرة الذاتية أو الموافقة في المتصفح أبدًا.",
          )}
        </p>
      </form>
    </div>
  );
}
