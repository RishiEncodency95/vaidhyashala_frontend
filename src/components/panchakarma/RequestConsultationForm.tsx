"use client";

import { useEffect, useId, useState, type FocusEvent, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { usePanchakarma } from "@/lib/content/panchakarma";
import { postCmsPage } from "@/lib/content/createCmsPage";
import { CONTACT_NAME_MAX_LENGTH, getContactMobileError, getContactNameError, sanitizeContactMobile, sanitizeContactName } from "@/lib/contactFields";
import FormFieldError from "@/components/common/FormFieldError";

const FIELDS = ["name", "mobile", "therapy", "preferredDate"] as const;
type Field = typeof FIELDS[number];
type FieldErrors = Partial<Record<Field, string>>;

const clinicDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
const FIELD_CLASS = "w-full rounded-md border border-[#D5CEC0] bg-[#FAF8F3]/60 px-3.5 py-2.5 text-[13.5px] text-[#1F3327] placeholder-[#8A958D] focus:border-[#0D3226] focus:bg-white focus:outline-none transition-colors aria-[invalid=true]:border-red-700";

export default function RequestConsultationForm() {
  const { requestForm } = usePanchakarma();
  const formId = useId();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [today, setToday] = useState("");
  // Read the clinic's current date after hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- syncs the date input with the clock
  useEffect(() => setToday(clinicDate.format(new Date())), []);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    therapy: "",
    preferredDate: "",
  });

  if (!requestForm) return null;

  const validateField = (field: Field, value: string, badInput = false): string => {
    switch (field) {
      case "name":
        return getContactNameError(value);
      case "mobile":
        return getContactMobileError(value);
      case "therapy":
        return value && !requestForm.items.some((option) => option.value === value) ? "Please choose one of the listed therapies." : "";
      case "preferredDate":
        if (badInput || (value && !/^\d{4}-\d{2}-\d{2}$/.test(value))) return "Enter a valid preferred date.";
        return value && value < clinicDate.format(new Date()) ? "Choose today or a future date." : "";
    }
  };

  const updateField = (field: Field, value: string, badInput = false) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
    if (fieldErrors[field]) {
      const message = validateField(field, value, badInput);
      setFieldErrors((previous) => ({ ...previous, [field]: message }));
    }
    if (error) setError("");
  };

  const errorId = (field: Field) => `${formId}-${field}-error`;
  const fieldProps = (field: Field) => ({
    id: `${formId}-${field}`,
    name: field,
    value: formData[field],
    "aria-invalid": fieldErrors[field] ? true : undefined,
    "aria-describedby": fieldErrors[field] ? errorId(field) : undefined,
    onBlur: (event: FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
      const message = validateField(field, event.currentTarget.value, event.currentTarget.validity.badInput);
      setFieldErrors((previous) => ({ ...previous, [field]: message }));
    },
    className: FIELD_CLASS,
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    const date = e.currentTarget.elements.namedItem("preferredDate");
    const badDateInput = date instanceof HTMLInputElement && date.validity.badInput;
    const errors = Object.fromEntries(FIELDS.map((field) => [field, validateField(field, formData[field], badDateInput)]));
    setFieldErrors(errors);
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      const control = e.currentTarget.elements.namedItem(firstInvalid);
      if (control instanceof HTMLElement) control.focus();
      return;
    }

    setSubmitting(true);
    try {
      await postCmsPage("panchakarma/consultation-requests", {
        name: formData.name.trim(),
        mobile: formData.mobile,
        ...(formData.therapy ? { therapy: formData.therapy } : {}),
        ...(formData.preferredDate ? { preferredDate: formData.preferredDate } : {}),
      });
      setSubmitted(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      const field = FIELDS.find((key) => message.startsWith(`${key}: `));
      if (field) setFieldErrors({ [field]: message.slice(field.length + 2) });
      else setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="consultation" className="w-full bg-[#FAF8F3] pt-2.5 sm:pt-3 pb-2.5 sm:pb-3 border-b border-[#ECE6DB]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E3DDCF] bg-white p-6 sm:p-8 lg:p-9 shadow-2xs">
          {/* Form Header */}
          <div className="max-w-2xl">
            <h2 className="font-serif text-[26px] sm:text-[30px] font-medium leading-tight text-[#0D3226]">
              {requestForm.heading}
            </h2>
            <p className="mt-1 text-[13.5px] sm:text-[14px] font-medium text-[#5A6860]">
              {requestForm.description}
            </p>
          </div>

          {submitted ? (
            <div role="status" className="mt-6 rounded-lg bg-[#F2F7F3] border border-[#C5DDCB] p-5 text-center">
              <h3 className="font-serif text-[18px] font-medium text-[#0D3226]">
                {requestForm.successTitle}
              </h3>
              <p className="mt-1 text-[13.5px] text-[#4A5950]">
                {requestForm.successMessage}
              </p>
            </div>
          ) : (
            <form noValidate onSubmit={handleSubmit} className="mt-6">
              <fieldset disabled={submitting} className="grid min-w-0 grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Name */}
                <div>
                  <label htmlFor={`${formId}-name`} className="block text-[12px] font-semibold uppercase tracking-wider text-[#4A5950] mb-1.5">
                    {requestForm.nameLabel}
                  </label>
                  <input
                    {...fieldProps("name")}
                    type="text"
                    required
                    autoComplete="name"
                    maxLength={CONTACT_NAME_MAX_LENGTH}
                    placeholder={requestForm.namePlaceholder}
                    onChange={(e) => updateField("name", sanitizeContactName(e.target.value))}
                  />
                  <FormFieldError id={errorId("name")} message={fieldErrors.name} />
                </div>

                {/* Mobile Number */}
                <div>
                  <label htmlFor={`${formId}-mobile`} className="block text-[12px] font-semibold uppercase tracking-wider text-[#4A5950] mb-1.5">
                    {requestForm.mobileLabel}
                  </label>
                  <input
                    {...fieldProps("mobile")}
                    type="tel"
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder={requestForm.mobilePlaceholder}
                    onChange={(e) => updateField("mobile", sanitizeContactMobile(e.target.value))}
                  />
                  <FormFieldError id={errorId("mobile")} message={fieldErrors.mobile} />
                </div>

                {/* Therapy of interest */}
                <div>
                  <label htmlFor={`${formId}-therapy`} className="block text-[12px] font-semibold uppercase tracking-wider text-[#4A5950] mb-1.5">
                    {requestForm.therapyLabel}
                  </label>
                  <select
                    {...fieldProps("therapy")}
                    onChange={(e) => updateField("therapy", e.target.value)}
                  >
                    <option value="">{requestForm.therapyPlaceholder}</option>
                    {requestForm.items.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <FormFieldError id={errorId("therapy")} message={fieldErrors.therapy} />
                </div>

                {/* Preferred date */}
                <div>
                  <label htmlFor={`${formId}-preferredDate`} className="block text-[12px] font-semibold uppercase tracking-wider text-[#4A5950] mb-1.5">
                    {requestForm.dateLabel}
                  </label>
                  <input
                    {...fieldProps("preferredDate")}
                    type="date"
                    min={today}
                    onFocus={() => setToday(clinicDate.format(new Date()))}
                    onChange={(e) => updateField("preferredDate", e.target.value, e.target.validity.badInput)}
                  />
                  <FormFieldError id={errorId("preferredDate")} message={fieldErrors.preferredDate} />
                </div>
              </fieldset>

              {/* Submit Button Row */}
              {error && <p role="alert" className="mt-4 text-right text-[13px] font-medium text-red-700">{error}</p>}
              <div className="mt-5 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="group disabled:opacity-60 inline-flex items-center gap-2 rounded-md bg-[#0A3527] px-6 sm:px-7 py-3 text-[14px] font-semibold text-white shadow-xs transition-all hover:bg-[#124534]"
                >
                  <span>{submitting ? "Sending..." : requestForm.buttonLabel}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
