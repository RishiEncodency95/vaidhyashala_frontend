"use client";

import { useId, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { useContactPage } from "@/lib/content/contact";
import { postCmsPage } from "@/lib/content/createCmsPage";
import PlanVisitCard from "@/components/contact/PlanVisitCard";
import FormFieldError from "@/components/common/FormFieldError";
import { CONTACT_NAME_MAX_LENGTH, getContactMobileError, getContactNameError, sanitizeContactMobile, sanitizeContactName } from "@/lib/contactFields";

const FIELDS = ["name", "mobile", "email", "enquiryAbout", "message", "consent"] as const;
type Field = typeof FIELDS[number];
type FieldErrors = Partial<Record<Field, string>>;

const EMAIL_MAX_LENGTH = 200;
const MESSAGE_MAX_LENGTH = 3000;
const EMAIL_PATTERN = /^(?:[a-z0-9_'+-]+\.)*[a-z0-9_'+-]*[a-z0-9_+-]@(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i;
const FIELD_CLASS = "w-full rounded-md border border-[#D5CEC0] bg-[#FAF8F3]/60 px-3.5 py-2.5 text-[13.5px] text-[#1F3327] placeholder-[#8A958D] focus:border-[#0D3226] focus:bg-white focus:outline-none transition-colors aria-[invalid=true]:border-red-700";

export default function EnquiryAndVisit() {
  const formId = useId();
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    email: "",
    enquiryAbout: "",
    message: "",
    consent: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const { enquiryForm, planVisit } = useContactPage();
  if (!enquiryForm && !planVisit) return null;

  const validateField = (field: Field, values: typeof formData): string => {
    switch (field) {
      case "name":
        return getContactNameError(values.name);
      case "mobile":
        return getContactMobileError(values.mobile);
      case "email": {
        const email = values.email.trim();
        if (email.length > EMAIL_MAX_LENGTH) return "Use 200 characters or fewer for the email address.";
        return email && !EMAIL_PATTERN.test(email) ? "Enter a valid email address." : "";
      }
      case "enquiryAbout":
        if (!values.enquiryAbout) return "Select what your enquiry is about.";
        return enquiryForm?.items.some(({ value }) => value === values.enquiryAbout) ? "" : "Choose one of the listed enquiry options.";
      case "message": {
        const message = values.message.trim();
        if (!message) return "Enter your message.";
        return message.length > MESSAGE_MAX_LENGTH ? "Use 3,000 characters or fewer for the message." : "";
      }
      case "consent":
        return values.consent ? "" : "Please agree to be contacted about your enquiry.";
    }
  };

  const updateField = <Key extends Field>(field: Key, value: typeof formData[Key]) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
    if (fieldErrors[field]) {
      const message = validateField(field, { ...formData, [field]: value });
      setFieldErrors((previous) => ({ ...previous, [field]: message }));
    }
    if (error) setError("");
  };

  const fieldId = (field: Field) => `${formId}-${field}`;
  const errorId = (field: Field) => `${fieldId(field)}-error`;
  const controlProps = (field: Field) => ({
    id: fieldId(field),
    name: field,
    "aria-invalid": fieldErrors[field] ? true : undefined,
    "aria-describedby": fieldErrors[field] ? errorId(field) : undefined,
    onBlur: () => {
      const message = validateField(field, formData);
      setFieldErrors((previous) => ({ ...previous, [field]: message }));
    },
  });
  const textFieldProps = (field: Exclude<Field, "consent">) => ({
    ...controlProps(field),
    value: formData[field],
    className: FIELD_CLASS,
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    const errors = Object.fromEntries(FIELDS.map((field) => [field, validateField(field, formData)]));
    setFieldErrors(errors);
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      const control = e.currentTarget.elements.namedItem(firstInvalid);
      if (control instanceof HTMLElement) control.focus();
      return;
    }

    setSubmitting(true);
    try {
      const email = formData.email.trim();
      await postCmsPage("contact/enquiries", {
        name: formData.name.trim(),
        mobile: formData.mobile,
        ...(email ? { email } : {}),
        enquiryAbout: formData.enquiryAbout,
        message: formData.message.trim(),
        consent: formData.consent,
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
    <section className="w-full bg-[#FAF7F2] py-4 sm:py-5 lg:py-6 border-b border-[#ECE6DB]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 xl:gap-10 items-stretch">
          {/* Left Column: Send us an enquiry form */}
          {enquiryForm && (
            <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-[#E3DDCF] bg-white p-5 sm:p-7 lg:p-8 shadow-2xs">
              <div>
                <span className="text-[11.5px] sm:text-[12px] font-semibold tracking-[1.5px] uppercase text-[#A58351]">
                  {enquiryForm.eyebrow}
                </span>
                <h2 id={`${formId}-heading`} className="mt-1 font-serif text-[28px] sm:text-[32px] lg:text-[36px] font-medium leading-[1.14] text-[#0D3226]">
                  {enquiryForm.heading}
                </h2>
                <p className="mt-1 text-[13.5px] sm:text-[14px] font-medium text-[#5A6860]">
                  {enquiryForm.description}
                </p>

                {submitted ? (
                  <div role="status" className="mt-6 rounded-lg bg-[#F2F7F3] border border-[#C5DDCB] p-6 text-center">
                    <h3 className="font-serif text-[18px] font-medium text-[#0D3226]">
                      {enquiryForm.successTitle}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] text-[#4A5950]">
                      {enquiryForm.successMessage}
                    </p>
                  </div>
                ) : (
                  <form noValidate onSubmit={handleSubmit} aria-labelledby={`${formId}-heading`} className="mt-5">
                    <fieldset disabled={submitting} className="min-w-0 space-y-3.5">
                      {/* Row 1: Full name & Mobile number */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor={fieldId("name")} className="block text-[12px] font-semibold text-[#4A5950] mb-1">
                            {enquiryForm.nameLabel} <span className="text-red-500">*</span>
                          </label>
                          <input
                            {...textFieldProps("name")}
                            type="text"
                            required
                            autoComplete="name"
                            maxLength={CONTACT_NAME_MAX_LENGTH}
                            placeholder={enquiryForm.namePlaceholder}
                            onChange={(e) => updateField("name", sanitizeContactName(e.target.value))}
                          />
                          <FormFieldError id={errorId("name")} message={fieldErrors.name} />
                        </div>

                        <div>
                          <label htmlFor={fieldId("mobile")} className="block text-[12px] font-semibold text-[#4A5950] mb-1">
                            {enquiryForm.mobileLabel} <span className="text-red-500">*</span>
                          </label>
                          <input
                            {...textFieldProps("mobile")}
                            type="tel"
                            required
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder={enquiryForm.mobilePlaceholder}
                            onChange={(e) => updateField("mobile", sanitizeContactMobile(e.target.value))}
                          />
                          <FormFieldError id={errorId("mobile")} message={fieldErrors.mobile} />
                        </div>
                      </div>

                      {/* Row 2: Email & Enquiry about */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor={fieldId("email")} className="block text-[12px] font-semibold text-[#4A5950] mb-1">
                            {enquiryForm.emailLabel}
                          </label>
                          <input
                            {...textFieldProps("email")}
                            type="email"
                            autoComplete="email"
                            maxLength={EMAIL_MAX_LENGTH}
                            placeholder={enquiryForm.emailPlaceholder}
                            onChange={(e) => updateField("email", e.target.value)}
                          />
                          <FormFieldError id={errorId("email")} message={fieldErrors.email} />
                        </div>

                        <div>
                          <label htmlFor={fieldId("enquiryAbout")} className="block text-[12px] font-semibold text-[#4A5950] mb-1">
                            {enquiryForm.enquiryAboutLabel} <span className="text-red-500">*</span>
                          </label>
                          <select
                            {...textFieldProps("enquiryAbout")}
                            required
                            onChange={(e) => updateField("enquiryAbout", e.target.value)}
                          >
                            <option value="">{enquiryForm.enquiryAboutPlaceholder}</option>
                            {enquiryForm.items.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <FormFieldError id={errorId("enquiryAbout")} message={fieldErrors.enquiryAbout} />
                        </div>
                      </div>

                      {/* Row 3: Your message */}
                      <div>
                        <label htmlFor={fieldId("message")} className="block text-[12px] font-semibold text-[#4A5950] mb-1">
                          {enquiryForm.messageLabel} <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          {...textFieldProps("message")}
                          required
                          rows={3}
                          maxLength={MESSAGE_MAX_LENGTH}
                          placeholder={enquiryForm.messagePlaceholder}
                          onChange={(e) => updateField("message", e.target.value)}
                        />
                        <FormFieldError id={errorId("message")} message={fieldErrors.message} />
                      </div>

                      {error && <p role="alert" className="text-[13px] font-medium text-red-700">{error}</p>}

                      {/* Row 4: Agreement Checkbox & Submit Button */}
                      <div className="pt-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                        <div>
                          <label htmlFor={fieldId("consent")} className="flex items-center gap-2.5 cursor-pointer text-[12.5px] text-[#4A5950]">
                            <input
                              {...controlProps("consent")}
                              type="checkbox"
                              required
                              checked={formData.consent}
                              onChange={(e) => updateField("consent", e.target.checked)}
                              className="h-4 w-4 shrink-0 rounded border-[#D5CEC0] text-[#0A3527] focus:ring-[#0A3527] aria-[invalid=true]:outline aria-[invalid=true]:outline-red-700"
                            />
                            <span>{enquiryForm.consentLabel}</span>
                          </label>
                          <FormFieldError id={errorId("consent")} message={fieldErrors.consent} />
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="group disabled:opacity-60 inline-flex items-center justify-center gap-2 rounded-md bg-[#0A3527] px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-xs transition-all hover:bg-[#124534]"
                        >
                          <span>{submitting ? "Sending..." : enquiryForm.buttonLabel}</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>
                      </div>
                    </fieldset>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* Right Column: Plan your visit card */}
          {planVisit && (
            <div className="lg:col-span-5 flex flex-col rounded-2xl border border-[#E3DDCF] bg-[#F1F5E8] shadow-2xs overflow-hidden">
              <PlanVisitCard content={planVisit} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
