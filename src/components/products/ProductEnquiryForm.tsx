"use client";

import { useId, useState, type FocusEvent, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useProductsPage } from "@/lib/content/products";
import { API_BASE } from "@/lib/api";
import { CONTACT_NAME_MAX_LENGTH, getContactMobileError, getContactNameError, sanitizeContactMobile, sanitizeContactName } from "@/lib/contactFields";
import FormFieldError from "@/components/common/FormFieldError";

const FIELDS = ["name", "mobile", "productName", "message"] as const;
type Field = typeof FIELDS[number];
type FieldErrors = Partial<Record<Field, string>>;

const PRODUCT_MAX_LENGTH = 160;
const MESSAGE_MAX_LENGTH = 2000;
const FIELD_CLASS = "w-full rounded-md border border-[#D5CDC0] bg-white px-4 py-2 text-[13.5px] sm:text-[14px] text-[#22332A] placeholder-[#8C988F] focus:border-[#0D3226] focus:outline-none shadow-2xs aria-[invalid=true]:border-red-700";

function validateField(field: Field, value: string): string {
  switch (field) {
    case "name":
      return getContactNameError(value);
    case "mobile":
      return getContactMobileError(value);
    case "productName":
      if (!value.trim()) return "Enter the product you are interested in.";
      if (value.trim().length > PRODUCT_MAX_LENGTH) return "Use 160 characters or fewer for the product.";
      return /[\p{L}\p{N}]/u.test(value) ? "" : "Enter a product name or code.";
    case "message":
      return value.trim().length > MESSAGE_MAX_LENGTH ? "Use 2,000 characters or fewer for the message." : "";
  }
}

export default function ProductEnquiryForm() {
  const formId = useId();
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    productName: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const { enquiryForm } = useProductsPage();
  if (!enquiryForm) return null;

  const updateField = (field: Field, value: string) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
    if (fieldErrors[field]) {
      const message = validateField(field, value);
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
    onBlur: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const message = validateField(field, event.currentTarget.value);
      setFieldErrors((previous) => ({ ...previous, [field]: message }));
    },
    className: FIELD_CLASS,
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    const errors = Object.fromEntries(FIELDS.map((field) => [field, validateField(field, formData[field])]));
    setFieldErrors(errors);
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      const control = e.currentTarget.elements.namedItem(firstInvalid);
      if (control instanceof HTMLElement) control.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/website/products/enquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          mobile: formData.mobile,
          productName: formData.productName.trim(),
          ...(formData.message.trim() ? { message: formData.message.trim() } : {}),
          source: "page-form",
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        const details: string[] = Array.isArray(json?.errors) ? json.errors.filter((detail: unknown) => typeof detail === "string") : [];
        const serverErrors: FieldErrors = {};
        for (const detail of details) {
          const field = FIELDS.find((key) => detail.startsWith(`${key}: `));
          if (field) serverErrors[field] ??= detail.slice(field.length + 2);
        }
        if (Object.keys(serverErrors).length) setFieldErrors(serverErrors);
        else setError(details[0] || json?.message || "Something went wrong. Please try again.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("We could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="enquire" className="w-full bg-[#FAF8F3] py-6 sm:py-8 border-b border-[#ECE6DB]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#ECE5D8] bg-[#F7F4EC] p-5 sm:p-7 shadow-2xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Left Column: Heading and info */}
            <div className="lg:col-span-4">
              <h2 className="font-serif text-[30px] sm:text-[34px] lg:text-[38px] font-medium text-[#0D3226] leading-tight">
                {enquiryForm.heading}
              </h2>
              <p className="mt-2 text-[14.5px] sm:text-[15px] font-medium leading-[1.6] text-[#4A5950]">
                {enquiryForm.description}
              </p>
            </div>

            {/* Right Column: Form */}
            <div className="lg:col-span-8">
              {submitted ? (
                <div role="status" className="rounded-lg bg-[#EFE9DF] p-6 text-center">
                  <h3 className="font-serif text-[18px] sm:text-[20px] font-medium text-[#0D3226]">
                    {enquiryForm.successTitle}
                  </h3>
                  <p className="mt-1.5 text-[14px] sm:text-[14.5px] font-medium text-[#4A5950]">
                    {enquiryForm.successMessage}
                  </p>
                </div>
              ) : (
                <form noValidate onSubmit={handleSubmit} className="space-y-3.5">
                  <fieldset disabled={submitting} className="grid min-w-0 grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`${formId}-name`} className="block text-[13px] sm:text-[13.5px] font-medium text-[#384A40] mb-1.5">
                        {enquiryForm.nameLabel}
                      </label>
                      <input
                        {...fieldProps("name")}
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
                      <label htmlFor={`${formId}-mobile`} className="block text-[13px] sm:text-[13.5px] font-medium text-[#384A40] mb-1.5">
                        {enquiryForm.mobileLabel}
                      </label>
                      <input
                        {...fieldProps("mobile")}
                        type="tel"
                        required
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder={enquiryForm.mobilePlaceholder}
                        onChange={(e) => updateField("mobile", sanitizeContactMobile(e.target.value))}
                      />
                      <FormFieldError id={errorId("mobile")} message={fieldErrors.mobile} />
                    </div>

                    <div>
                      <label htmlFor={`${formId}-productName`} className="block text-[13px] sm:text-[13.5px] font-medium text-[#384A40] mb-1.5">
                        {enquiryForm.productLabel}
                      </label>
                      <input
                        {...fieldProps("productName")}
                        type="text"
                        required
                        maxLength={PRODUCT_MAX_LENGTH}
                        placeholder={enquiryForm.productPlaceholder}
                        onChange={(e) => updateField("productName", e.target.value)}
                      />
                      <FormFieldError id={errorId("productName")} message={fieldErrors.productName} />
                    </div>

                    <div>
                      <label htmlFor={`${formId}-message`} className="block text-[13px] sm:text-[13.5px] font-medium text-[#384A40] mb-1.5">
                        {enquiryForm.messageLabel}
                      </label>
                      <textarea
                        {...fieldProps("message")}
                        rows={2}
                        maxLength={MESSAGE_MAX_LENGTH}
                        placeholder={enquiryForm.messagePlaceholder}
                        onChange={(e) => updateField("message", e.target.value)}
                      />
                      <FormFieldError id={errorId("message")} message={fieldErrors.message} />
                    </div>
                  </fieldset>

                  {error && <p role="alert" className="text-[13px] font-medium text-red-700">{error}</p>}
                  <div className="flex flex-wrap items-center gap-3 pt-1.5">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="group disabled:opacity-60 inline-flex items-center gap-2 rounded-md bg-[#0A3527] px-6 py-2.5 text-[14px] font-semibold text-white shadow-xs transition-all hover:bg-[#124534]"
                    >
                      <span>{submitting ? "Sending..." : enquiryForm.buttonLabel}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>

                    <Link
                      href={enquiryForm.contactLink || "/contact"}
                      className="inline-flex items-center rounded-md border border-[#D0C7B8] bg-white px-5 py-2.5 text-[14px] font-medium text-[#123E30] transition-colors hover:bg-[#FAF8F3]"
                    >
                      {enquiryForm.contactLabel}
                    </Link>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
