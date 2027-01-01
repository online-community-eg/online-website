"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, LoaderCircle, ShieldCheck, Trash2 } from "lucide-react";
import {
  EMPTY_MEMBER_DRAFT,
  MEMBER_ACADEMIC_STATUS_OPTIONS,
  MEMBER_DEPARTMENT_OPTIONS,
  MEMBER_FACULTY_OPTIONS,
  MEMBER_PRIMARY_TRACK_OPTIONS,
  MEMBER_UNIVERSITY_OPTIONS,
  isValidMemberEmail,
  isValidMemberWhatsapp,
  normalizeMemberDigits,
  normalizeMemberWebUrl,
  type MemberDraftValues,
} from "../../shared/member-application";
import { formatDate, formatNumber, useLang, useT } from "../i18n";
import { href } from "../lib/router";
import {
  MemberApplicationSubmitError,
  submitMemberApplication,
} from "../services/member-application";
import { ButtonLink } from "../components/ui";
import { RadioGroup, SearchableSelect, type ChoiceOption } from "./controls";
import { clearMemberDraft, loadMemberDraft, saveMemberDraft } from "./member-draft";
import {
  Consent,
  FileUpload,
  Stepper,
  TextAreaField,
  TextField,
  type UploadError,
} from "./fields";

type FormErrors = Partial<Record<keyof MemberDraftValues | "cv" | "dataConsent", string>>;

const facultyLabelsAr: Record<(typeof MEMBER_FACULTY_OPTIONS)[number], string> = {
  "Faculty of Computers and Artificial Intelligence": "كلية الحاسبات والذكاء الاصطناعي",
  "Faculty of Engineering": "كلية الهندسة",
  "Faculty of Science": "كلية العلوم",
  Other: "أخرى",
};

const universityLabelsAr: Record<(typeof MEMBER_UNIVERSITY_OPTIONS)[number], string> = {
  "Capital University": "جامعة العاصمة",
  "Helwan National University": "جامعة حلوان الأهلية",
  "Cairo University": "جامعة القاهرة",
  "Ain Shams University": "جامعة عين شمس",
  Other: "أخرى",
};

const academicLabelsAr: Record<(typeof MEMBER_ACADEMIC_STATUS_OPTIONS)[number], string> = {
  "Level 1": "المستوى الأول",
  "Level 2": "المستوى الثاني",
  "Level 3": "المستوى الثالث",
  "Level 4": "المستوى الرابع",
  Graduate: "خريج",
};

const departmentLabelsAr: Record<(typeof MEMBER_DEPARTMENT_OPTIONS)[number], string> = {
  "Computer Science (CS)": "علوم الحاسب (CS)",
  "Artificial Intelligence (AI)": "الذكاء الاصطناعي (AI)",
  "Information Systems (IS)": "نظم المعلومات (IS)",
  "Information Technology (IT)": "تكنولوجيا المعلومات (IT)",
  "Software Engineering (SE)": "هندسة البرمجيات (SE)",
  Other: "أخرى",
};

const trackLabelsAr: Record<(typeof MEMBER_PRIMARY_TRACK_OPTIONS)[number], string> = {
  "Classical Machine Learning": "تعلّم الآلة الكلاسيكي (Classical ML)",
  "Deep Learning": "التعلّم العميق (Deep Learning)",
  "Computer Vision": "رؤية الحاسب (Computer Vision)",
  "Agentic AI": "الذكاء الاصطناعي الوكيل (Agentic AI)",
  "Data Science": "علم البيانات (Data Science)",
  "Data Analysis": "تحليل البيانات (Data Analysis)",
  "Software Engineering": "هندسة البرمجيات (Software Engineering)",
  "System Design": "تصميم الأنظمة (System Design)",
  "Backend Development": "تطوير الواجهات الخلفية (Backend)",
  "Frontend Development": "تطوير الواجهات الأمامية (Frontend)",
  "Full Stack Development": "تطوير متكامل (Full Stack)",
  "Mobile App Development": "تطوير تطبيقات الموبايل (Mobile)",
  "Cloud Computing": "الحوسبة السحابية (Cloud Computing)",
  DevOps: "عمليات التطوير (DevOps)",
  Cybersecurity: "الأمن السيبراني (Cybersecurity)",
  Other: "أخرى",
};

function toOptions<T extends string>(
  values: readonly T[],
  arMap: Record<T, string>,
  lang: "en" | "ar",
): ChoiceOption[] {
  return values.map((value) => ({ value, label: lang === "ar" ? arMap[value] : value }));
}

/**
 * Independent Member Application Form (`POST /api/v1/applications` -> `DS_HR_PIPELINE`).
 * Uses its own validation, state, draft key, and submission flow.
 */
export default function MemberApplicationForm() {
  const t = useT();
  const { lang } = useLang();

  const [values, setValues] = useState<MemberDraftValues>(EMPTY_MEMBER_DRAFT);
  const [cv, setCv] = useState<File | null>(null);
  const [cvError, setCvError] = useState<UploadError | undefined>();
  const [dataConsent, setDataConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState<"idle" | "submitting" | "submitted" | "failed">("idle");
  const [reference, setReference] = useState("");
  const [errorReason, setErrorReason] = useState<MemberApplicationSubmitError["reason"] | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusHeadingRef = useRef(false);

  const steps = [
    t("Personal info", "البيانات الشخصية"),
    t("Academic details", "البيانات الأكاديمية"),
    t("Profiles & CV", "الروابط والسيرة الذاتية"),
    t("Technical profile", "الملف التقني"),
    t("Consent & submit", "الموافقة والإرسال"),
  ];

  // Hydrate draft after mount to stay strictly SSR-safe.
  useEffect(() => {
    const loaded = loadMemberDraft();
    if (loaded) {
      setValues(loaded.values);
      setDraftSavedAt(loaded.savedAt);
      setRestoredDraft(true);
    }
    setHydrated(true);
  }, []);

  // Debounced draft save (never stores CV, consent, or honeypot).
  useEffect(() => {
    if (!hydrated || phase === "submitted") return;
    const hasContent = Object.values(values).some((v) => v.trim().length > 0);
    if (!hasContent) return;
    const timer = window.setTimeout(() => {
      const saved = saveMemberDraft(values);
      if (saved) setDraftSavedAt(saved);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [hydrated, values, phase]);

  useEffect(() => {
    if (focusHeadingRef.current) {
      focusHeadingRef.current = false;
      stepHeadingRef.current?.focus();
    }
  }, [step]);

  const busy = phase === "submitting";

  function updateField<K extends keyof MemberDraftValues>(key: K, next: MemberDraftValues[K]) {
    setValues((prev) => {
      const updated = { ...prev, [key]: next };
      if (key === "faculty" && next !== "Other") updated.facultyOther = "";
      if (key === "university" && next !== "Other") updated.universityOther = "";
      if (key === "department" && next !== "Other") updated.departmentOther = "";
      if (key === "primaryTrack" && next !== "Other") updated.primaryTrackOther = "";
      return updated;
    });
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      if (key === "faculty") delete copy.facultyOther;
      if (key === "university") delete copy.universityOther;
      if (key === "department") delete copy.departmentOther;
      if (key === "primaryTrack") delete copy.primaryTrackOther;
      return copy;
    });
    if (phase === "failed") setPhase("idle");
  }

  function validateStep(targetStep: number): FormErrors {
    const next: FormErrors = {};
    if (targetStep === 0) {
      if (values.lastName.trim().length < 2) {
        next.lastName = t("Enter your last name.", "أدخل اسم العائلة.");
      }
      if (!isValidMemberWhatsapp(values.whatsappNumber)) {
        next.whatsappNumber = t("Enter a valid WhatsApp number.", "أدخل رقم واتساب صحيح.");
      }
      if (!isValidMemberEmail(values.email)) {
        next.email = t("Enter a valid email address.", "أدخل بريدًا إلكترونيًا صحيحًا.");
      }
    } else if (targetStep === 1) {
      if (!values.faculty) next.faculty = t("Select your faculty.", "اختر كليتك.");
      if (values.faculty === "Other" && values.facultyOther.trim().length < 2) {
        next.facultyOther = t("Specify your faculty.", "اذكر اسم كليتك.");
      }
      if (!values.university) next.university = t("Select your university.", "اختر جامعتك.");
      if (values.university === "Other" && values.universityOther.trim().length < 2) {
        next.universityOther = t("Specify your university.", "اذكر اسم جامعتك.");
      }
      if (!values.academicStatus) {
        next.academicStatus = t("Select your academic status.", "اختر سنتك الدراسية.");
      }
      if (!values.department) next.department = t("Select your department.", "اختر قسمك أو تخصصك.");
      if (values.department === "Other" && values.departmentOther.trim().length < 2) {
        next.departmentOther = t("Specify your department or major.", "اذكر قسمك أو تخصصك.");
      }
    } else if (targetStep === 2) {
      if (!values.linkedinProfile.trim() || !normalizeMemberWebUrl(values.linkedinProfile)) {
        next.linkedinProfile = t(
          "Enter a valid HTTPS LinkedIn URL.",
          "أدخل رابط LinkedIn صحيحًا.",
        );
      }
      if (values.github.trim() && !normalizeMemberWebUrl(values.github)) {
        next.github = t("Enter a valid HTTPS GitHub URL.", "أدخل رابط GitHub صحيحًا.");
      }
      if (values.portfolio.trim() && !normalizeMemberWebUrl(values.portfolio)) {
        next.portfolio = t("Enter a valid HTTPS URL.", "أدخل رابطًا صحيحًا.");
      }
      if (!cv) {
        next.cv =
          cvError === "size"
            ? t("File exceeds the 5 MB limit.", "حجم الملف يتجاوز ٥ ميغابايت.")
            : cvError === "type"
              ? t("Upload a PDF file only.", "ارفع ملف PDF فقط.")
              : t("Upload your CV as a PDF.", "ارفع سيرتك الذاتية بصيغة PDF.");
      }
    } else if (targetStep === 3) {
      if (!values.primaryTrack) {
        next.primaryTrack = t("Select your primary track.", "اختر مسارك الأساسي.");
      }
      if (values.primaryTrack === "Other" && values.primaryTrackOther.trim().length < 2) {
        next.primaryTrackOther = t("Specify your track.", "اذكر مسارك.");
      }
      if (values.coreTechStack.trim().length < 2) {
        next.coreTechStack = t(
          "Share your core tech stack and tools.",
          "اذكر التقنيات والأدوات التي تستخدمها.",
        );
      }
    } else if (targetStep === 4) {
      if (!dataConsent) {
        next.dataConsent = t(
          "Please confirm data processing consent to continue.",
          "يرجى الموافقة على معالجة البيانات للمتابعة.",
        );
      }
    }
    return next;
  }

  function focusFirstError(found: FormErrors) {
    const firstKey = Object.keys(found)[0];
    if (!firstKey) return;
    const targetId =
      firstKey === "dataConsent" ? "consent" : `member-${firstKey}`;
    window.setTimeout(() => {
      const el = document.getElementById(targetId);
      el?.focus({ preventScroll: false });
    }, 0);
  }

  function nextStep() {
    const found = validateStep(step);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      focusFirstError(found);
      return;
    }
    setErrors({});
    focusHeadingRef.current = true;
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    for (let i = 0; i < steps.length; i++) {
      const found = validateStep(i);
      if (Object.keys(found).length > 0) {
        setErrors(found);
        focusHeadingRef.current = true;
        setStep(i);
        focusFirstError(found);
        return;
      }
    }
    if (!cv) return;

    setErrors({});
    setPhase("submitting");
    setErrorReason(null);
    setErrorMessage("");
    try {
      const receipt = await submitMemberApplication({
        firstName: values.firstName.trim() || undefined,
        lastName: values.lastName.trim(),
        whatsappNumber: normalizeMemberDigits(values.whatsappNumber).trim(),
        email: values.email.trim(),
        faculty: values.faculty,
        facultyOther: values.faculty === "Other" ? values.facultyOther.trim() : "",
        university: values.university,
        universityOther: values.university === "Other" ? values.universityOther.trim() : "",
        academicStatus: values.academicStatus,
        department: values.department,
        departmentOther: values.department === "Other" ? values.departmentOther.trim() : "",
        linkedinProfile: normalizeMemberWebUrl(values.linkedinProfile) ?? values.linkedinProfile.trim(),
        github: values.github.trim() ? (normalizeMemberWebUrl(values.github) ?? values.github.trim()) : "",
        portfolio: values.portfolio.trim()
          ? (normalizeMemberWebUrl(values.portfolio) ?? values.portfolio.trim())
          : "",
        primaryTrack: values.primaryTrack,
        primaryTrackOther: values.primaryTrack === "Other" ? values.primaryTrackOther.trim() : "",
        coreTechStack: values.coreTechStack.trim(),
        topProjects: values.topProjects.trim(),
        additionalComments: values.additionalComments.trim(),
        cv,
        dataConsent: true,
        website: honeypot || undefined,
      });
      clearMemberDraft();
      setReference(receipt.reference);
      setPhase("submitted");
    } catch (err) {
      if (err instanceof MemberApplicationSubmitError) {
        setErrorReason(err.reason);
        setErrorMessage(err.serverMessage ?? "");
      } else {
        setErrorReason("unavailable");
      }
      setPhase("failed");
    }
  }

  function discardDraft() {
    clearMemberDraft();
    setValues(EMPTY_MEMBER_DRAFT);
    setCv(null);
    setCvError(undefined);
    setDataConsent(false);
    setErrors({});
    setDraftSavedAt(null);
    setRestoredDraft(false);
    setStep(0);
  }

  if (phase === "submitted") {
    return (
      <div className="form-card form-success" role="status" aria-live="polite">
        <CircleCheck size={40} className="success-icon" aria-hidden />
        <h2>{t("Application received", "تم استلام طلبك")}</h2>
        <p>
          {t(
            "Thank you for applying to join ONLINE. Our People Operations team will review your application and follow up by email.",
            "شكرًا لتقديمك للانضمام إلى ONLINE. سيراجع فريق عمليات الأفراد طلبك ويتواصل معك عبر البريد الإلكتروني.",
          )}
        </p>
        {reference && (
          <p className="reference-code" dir="ltr">
            <span>{t("Reference", "المرجع")}</span>
            <strong>{reference}</strong>
          </p>
        )}
        <div className="hero-actions">
          <ButtonLink to={href("home")}>{t("Back to home", "العودة إلى الرئيسية")}</ButtonLink>
          <ButtonLink to={href("courses")} variant="secondary">
            {t("Browse courses", "تصفّح الدورات")}
          </ButtonLink>
        </div>
      </div>
    );
  }

  const totalSteps = formatNumber(steps.length, lang);
  const currentStepLabel = formatNumber(step + 1, lang);

  return (
    <div className="form-card">
      <div className="form-head">
        <Stepper steps={steps} current={step} />
        <div className="form-step-meta">
          <p className="eyebrow">
            {t(`Step ${currentStepLabel} of ${totalSteps}`, `الخطوة ${currentStepLabel} من ${totalSteps}`)}
          </p>
          <h3 id="member-step-title" ref={stepHeadingRef} tabIndex={-1}>
            {steps[step]}
          </h3>
        </div>
        {(restoredDraft || draftSavedAt) && (
          <div className="draft-bar" role="status" aria-live="polite">
            <span>
              {draftSavedAt
                ? t(
                    `Draft saved locally (${formatDate(new Date(draftSavedAt).toISOString(), lang, { hour: "numeric", minute: "2-digit" })}). CV and consent are never stored.`,
                    `المسودة محفوظة محليًا (${formatDate(new Date(draftSavedAt).toISOString(), lang, { hour: "numeric", minute: "2-digit" })}). لا تُحفظ السيرة الذاتية أو الموافقة.`,
                  )
                : t("Restored your saved draft.", "تمت استعادة مسودتك المحفوظة.")}
            </span>
            <button type="button" className="draft-clear" onClick={discardDraft}>
              <Trash2 size={14} aria-hidden />
              <span>{t("Clear draft", "مسح المسودة")}</span>
            </button>
          </div>
        )}
      </div>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <div className="honeypot" aria-hidden="true">
          <label htmlFor="member-website">Website</label>
          <input
            id="member-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 0}
          aria-labelledby="member-step-title"
        >
          <legend className="sr-only">{t("Personal info", "البيانات الشخصية")}</legend>
          <div className="field-grid">
            <TextField
              id="member-firstName"
              label={t("First Name", "الاسم الأول")}
              optional
              autoComplete="given-name"
              value={values.firstName}
              onChange={(v) => updateField("firstName", v)}
              error={errors.firstName}
            />
            <TextField
              id="member-lastName"
              label={t("Last Name", "اسم العائلة")}
              autoComplete="family-name"
              value={values.lastName}
              onChange={(v) => updateField("lastName", v)}
              error={errors.lastName}
            />
            <TextField
              id="member-whatsappNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              ltr
              label={t("WhatsApp Number", "رقم واتساب")}
              placeholder="+20 100 000 0000"
              value={values.whatsappNumber}
              onChange={(v) => updateField("whatsappNumber", v)}
              error={errors.whatsappNumber}
            />
            <TextField
              id="member-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              ltr
              label={t("Email Address", "البريد الإلكتروني")}
              placeholder="name@example.com"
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
          aria-labelledby="member-step-title"
        >
          <legend className="sr-only">{t("Academic details", "البيانات الأكاديمية")}</legend>
          <div className="stack-md">
            <RadioGroup
              id="member-faculty"
              name="member-faculty"
              legend={t("Faculty", "الكلية")}
              options={toOptions(MEMBER_FACULTY_OPTIONS, facultyLabelsAr, lang)}
              value={values.faculty}
              onChange={(v) => updateField("faculty", v)}
              error={errors.faculty}
            />
            {values.faculty === "Other" && (
              <TextField
                id="member-facultyOther"
                label={t("Faculty — Other", "الكلية — أخرى")}
                value={values.facultyOther}
                onChange={(v) => updateField("facultyOther", v)}
                error={errors.facultyOther}
              />
            )}

            <RadioGroup
              id="member-university"
              name="member-university"
              legend={t("University", "الجامعة")}
              options={toOptions(MEMBER_UNIVERSITY_OPTIONS, universityLabelsAr, lang)}
              value={values.university}
              onChange={(v) => updateField("university", v)}
              error={errors.university}
            />
            {values.university === "Other" && (
              <TextField
                id="member-universityOther"
                label={t("University — Other", "الجامعة — أخرى")}
                value={values.universityOther}
                onChange={(v) => updateField("universityOther", v)}
                error={errors.universityOther}
              />
            )}

            <RadioGroup
              id="member-academicStatus"
              name="member-academicStatus"
              legend={t("Academic Status / Year", "السنة الدراسية")}
              options={toOptions(MEMBER_ACADEMIC_STATUS_OPTIONS, academicLabelsAr, lang)}
              value={values.academicStatus}
              onChange={(v) => updateField("academicStatus", v)}
              error={errors.academicStatus}
              compact
            />

            <RadioGroup
              id="member-department"
              name="member-department"
              legend={t("Department / Major", "القسم / التخصص")}
              options={toOptions(MEMBER_DEPARTMENT_OPTIONS, departmentLabelsAr, lang)}
              value={values.department}
              onChange={(v) => updateField("department", v)}
              error={errors.department}
            />
            {values.department === "Other" && (
              <TextField
                id="member-departmentOther"
                label={t("Department / Major — Other", "القسم / التخصص — أخرى")}
                value={values.departmentOther}
                onChange={(v) => updateField("departmentOther", v)}
                error={errors.departmentOther}
              />
            )}
          </div>
        </fieldset>

        <fieldset
          className="form-section-group"
          disabled={busy}
          hidden={step !== 2}
          aria-labelledby="member-step-title"
        >
          <legend className="sr-only">{t("Profiles & CV", "الروابط والسيرة الذاتية")}</legend>
          <div className="stack-md">
            <TextField
              id="member-linkedinProfile"
              type="url"
              inputMode="url"
              ltr
              label={t("LinkedIn Profile", "حساب LinkedIn")}
              placeholder="https://linkedin.com/in/..."
              value={values.linkedinProfile}
              onChange={(v) => updateField("linkedinProfile", v)}
              error={errors.linkedinProfile}
            />
            <div className="field-grid">
              <TextField
                id="member-github"
                type="url"
                inputMode="url"
                ltr
                optional
                label={t("GitHub", "حساب GitHub")}
                placeholder="https://github.com/..."
                value={values.github}
                onChange={(v) => updateField("github", v)}
                error={errors.github}
              />
              <TextField
                id="member-portfolio"
                type="url"
                inputMode="url"
                ltr
                optional
                label={t("Portfolio / Personal Website", "معرض الأعمال / الموقع الشخصي")}
                placeholder="https://..."
                value={values.portfolio}
                onChange={(v) => updateField("portfolio", v)}
                error={errors.portfolio}
              />
            </div>
            <FileUpload
              id="member-cv"
              label={t("Resume / CV Upload (PDF)", "السيرة الذاتية (PDF)")}
              value={cv}
              error={errors.cv}
              onChange={(file, problem) => {
                setCv(file);
                setCvError(problem);
                setErrors((prev) => ({
                  ...prev,
                  cv:
                    problem === "size"
                      ? t("File exceeds the 5 MB limit.", "حجم الملف يتجاوز ٥ ميغابايت.")
                      : problem === "type"
                        ? t("Upload a PDF file only.", "ارفع ملف PDF فقط.")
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
          aria-labelledby="member-step-title"
        >
          <legend className="sr-only">{t("Technical profile", "الملف التقني")}</legend>
          <div className="stack-md">
            <SearchableSelect
              id="member-primaryTrack"
              label={t("Primary Track Applying For", "المسار التقني الأساسي")}
              placeholder={t("Select a track", "اختر مسارًا")}
              searchPlaceholder={t("Search tracks…", "ابحث في المسارات…")}
              options={toOptions(MEMBER_PRIMARY_TRACK_OPTIONS, trackLabelsAr, lang)}
              value={values.primaryTrack}
              onChange={(v) => updateField("primaryTrack", v)}
              error={errors.primaryTrack}
            />
            {values.primaryTrack === "Other" && (
              <TextField
                id="member-primaryTrackOther"
                label={t("Primary Track — Other", "المسار الأساسي — أخرى")}
                value={values.primaryTrackOther}
                onChange={(v) => updateField("primaryTrackOther", v)}
                error={errors.primaryTrackOther}
              />
            )}
            <TextAreaField
              id="member-coreTechStack"
              label={t("Core Tech Stack & Tools", "التقنيات والأدوات الأساسية")}
              hint={t(
                "Mention languages, frameworks, libraries, tools, and platforms you actually use.",
                "اذكر اللغات والأطر والمكتبات والأدوات التي تستخدمها فعليًا.",
              )}
              maxLength={2000}
              value={values.coreTechStack}
              onChange={(v) => updateField("coreTechStack", v)}
              error={errors.coreTechStack}
            />
            <TextAreaField
              id="member-topProjects"
              label={t("Top 1–2 Projects", "أهم مشروع أو مشروعين")}
              hint={t(
                "Short descriptions and links if available.",
                "وصف مختصر وروابط إن توفرت.",
              )}
              optional
              maxLength={2000}
              value={values.topProjects}
              onChange={(v) => updateField("topProjects", v)}
              error={errors.topProjects}
            />
            <TextAreaField
              id="member-additionalComments"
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
          aria-labelledby="member-step-title"
        >
          <legend className="sr-only">{t("Consent & submit", "الموافقة والإرسال")}</legend>
          <Consent
            checked={dataConsent}
            purpose={t("review my membership application", "مراجعة طلب عضويتي")}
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
                      "A similar membership application was just submitted. Please wait a moment.",
                      "تم إرسال طلب عضوية مشابه للتو. انتظر قليلًا قبل إعادة المحاولة.",
                    )
                  : errorReason === "access_denied"
                    ? t(
                        "CV upload permissions are not enabled on the server yet. Your draft is saved locally.",
                        "صلاحيات رفع السيرة الذاتية غير مفعّلة على الخادم بعد. مسودتك محفوظة محليًا.",
                      )
                    : errorMessage ||
                      t(
                        "We couldn’t submit your application right now. Your draft is saved locally.",
                        "تعذّر إرسال طلبك حاليًا. مسودتك محفوظة محليًا.",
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
                <span>{t("Submit membership application", "إرسال طلب العضوية")}</span>
              )}
            </button>
          )}
        </div>

        <p className="form-privacy">
          <ShieldCheck size={16} aria-hidden />
          {t(
            "Text drafts save locally for 7 days. Your CV and consent are never persisted in browser storage.",
            "تُحفظ المسودات النصية محليًا لمدة ٧ أيام. لا تُحفظ السيرة الذاتية أو الموافقة في المتصفح أبدًا.",
          )}
        </p>
      </form>
    </div>
  );
}
