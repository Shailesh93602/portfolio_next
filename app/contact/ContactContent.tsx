"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { fadeIn, staggerContainer } from "@/lib/animations";
import {
  MailIcon,
  MapPinIcon,
  GithubIcon,
  LinkedinIcon,
  TwitterIcon,
} from "@/components/icons";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { SOCIAL_LINKS, CONTACT_INFO } from "@/lib/constants";
import {
  isPlausiblePhone,
  normalisePhone,
  PHONE_ERROR_MESSAGE,
} from "@/lib/phone";
import {
  useForm,
  UseFormRegister,
  RegisterOptions,
  SubmitHandler,
} from "react-hook-form";

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
  }
}

type FormData = {
  fullName: string;
  email: string;
  phoneNumber?: string;
  subject: string;
  message: string;
  /** Honeypot. Off-screen and out of the tab order; see app/api/contact. */
  website?: string;
};

interface InputFieldProps {
  label: string;
  name: keyof FormData;
  type: string;
  rules?: RegisterOptions<FormData, keyof FormData>;
  error?: string;
  register: UseFormRegister<FormData>;
  /** The form is noValidate, so "required" must be stated to assistive tech. */
  required?: boolean;
  autoComplete?: string;
}

const InputField: React.FC<InputFieldProps> = ({
  label,
  name,
  type,
  rules,
  error,
  register,
  required,
  autoComplete,
}) => {
  const errorId = `${name}-error`;
  return (
    <div className="mb-4">
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-foreground"
      >
        {label}
      </label>
      <input
        id={name}
        type={type}
        aria-required={required ? "true" : undefined}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error ? errorId : undefined}
        autoComplete={autoComplete}
        {...register(name, rules)}
        className={`w-full rounded-md border bg-background px-4 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary ${
          error ? "border-destructive-accent" : "border-input"
        }`}
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-1 text-sm text-destructive-accent"
        >
          {error}
        </p>
      )}
    </div>
  );
};

export const ContactContent: React.FC = () => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      fullName: "",
      email: "",
      phoneNumber: "",
      subject: "",
      message: "",
      website: "",
    },
  });

  const [submitStatus, setSubmitStatus] = useState<
    "success-sent" | "success-fallback" | "rate-limited" | "error" | null
  >(null);
  const statusBannerRef = React.useRef<HTMLDivElement>(null);

  // Scroll the status banner into view on every new state — the banner lives
  // below the submit button on tall forms, which previously read as "silent
  // success" because the user never saw it.
  React.useEffect(() => {
    if (!submitStatus) return;
    statusBannerRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [submitStatus]);

  const openMailtoFallback = (data: FormData) => {
    const phoneSegment = data.phoneNumber ? `\nPhone: ${data.phoneNumber}` : "";
    const subject = encodeURIComponent(`[Portfolio Contact] ${data.subject}`);
    const body = encodeURIComponent(
      `Name: ${data.fullName}\nEmail: ${data.email}${phoneSegment}\n\n${data.message}`
    );
    window.location.href = `mailto:${CONTACT_INFO.EMAIL}?subject=${subject}&body=${body}`;
  };

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    try {
      setSubmitStatus(null);

      // Send the phone number in one canonical shape ("+919313026530")
      // regardless of how it was typed, so the email I receive is consistent.
      const payload: FormData = {
        ...data,
        phoneNumber: data.phoneNumber
          ? normalisePhone(data.phoneNumber)
          : data.phoneNumber,
      };

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      // 503 with fallback: "mailto" means Resend isn't configured in prod yet;
      // open the mail client so the user's message still reaches me.
      if (res.status === 503) {
        const payload = await res.json().catch(() => ({}));
        if (payload?.fallback === "mailto") {
          openMailtoFallback(data);
          setSubmitStatus("success-fallback");
          reset();
          setTimeout(() => setSubmitStatus(null), 12000);
          return;
        }
      }

      // 429 = rate-limited. Show a friendly message instead of the generic
      // "something went wrong" — the 5 req/hr per-IP limit is intentional.
      if (res.status === 429) {
        setSubmitStatus("rate-limited");
        setTimeout(() => setSubmitStatus(null), 10000);
        return;
      }

      if (!res.ok) {
        throw new Error(`Contact API returned ${res.status}`);
      }

      // Track GA event
      if (typeof window !== "undefined" && window.gtag) {
        window.gtag("event", "contact_form_submit", {
          event_category: "engagement",
          event_label: "contact_form",
          value: 1,
        });
      }

      setSubmitStatus("success-sent");
      reset();
      setTimeout(() => setSubmitStatus(null), 12000);
    } catch (error) {
      console.error("Contact form submit failed:", error);
      setSubmitStatus("error");
      setTimeout(() => setSubmitStatus(null), 5000);
    }
  };

  return (
    <div className="container py-24">
      {/* LCP: no opacity:0 in the server HTML; transform-only CSS entrance
          (__tests__/lcp-visible-first-paint.test.tsx). */}
      <section className="mb-16 text-center motion-safe:animate-[rise-in_0.5s_ease-out]">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Contact <span className="text-primary">Me</span>
        </h1>
        <p className="text-muted-foreground">
          Questions about my work, or just want to talk engineering? Send a
          message and I&apos;ll get back to you.
        </p>
      </section>

      <motion.div
        initial={false}
        whileInView="visible"
        viewport={{ once: true }}
        variants={staggerContainer(0.1)}
        className="grid gap-10 md:grid-cols-2 md:gap-12 lg:gap-16"
      >
        {/* Contact Information */}
        <motion.div variants={fadeIn(0.2)}>
          <h2 className="mb-8 text-2xl font-bold">Get in Touch</h2>
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <MailIcon className="mt-1 h-5 w-5 text-primary" />
              <div>
                <h3 className="font-semibold">Email</h3>
                <a
                  href={`mailto:${CONTACT_INFO.EMAIL}`}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {CONTACT_INFO.EMAIL}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <MapPinIcon className="mt-1 h-5 w-5 text-primary" />
              <div>
                <h3 className="font-semibold">Location</h3>
                <p className="text-muted-foreground">{CONTACT_INFO.LOCATION}</p>
              </div>
            </div>
          </div>
          <div className="mt-8">
            <h3 className="mb-4 font-semibold">Follow Me</h3>
            <div className="flex gap-4">
              <Button variant="ghost" size="icon" asChild>
                <a
                  href={SOCIAL_LINKS.GITHUB}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit my GitHub profile"
                >
                  <GithubIcon className="h-5 w-5" />
                </a>
              </Button>
              <Button variant="ghost" size="icon" asChild>
                <a
                  href={SOCIAL_LINKS.LINKEDIN}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit my LinkedIn profile"
                >
                  <LinkedinIcon className="h-5 w-5" />
                </a>
              </Button>
              <Button variant="ghost" size="icon" asChild>
                <a
                  href={SOCIAL_LINKS.TWITTER}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit my Twitter profile"
                >
                  <TwitterIcon className="h-5 w-5" />
                </a>
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Contact Form */}
        <motion.div variants={fadeIn(0.3)}>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
            noValidate
          >
            <p className="text-sm text-muted-foreground">
              Fields marked * are required.
            </p>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <InputField
                label="Full Name *"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                rules={{ required: "Full name is required" }}
                error={errors.fullName?.message}
                register={register}
              />
              <InputField
                label="Email Address *"
                name="email"
                type="email"
                required
                autoComplete="email"
                rules={{
                  required: "Email is required",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Invalid email format",
                  },
                }}
                error={errors.email?.message}
                register={register}
              />
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <InputField
                label="Phone Number"
                name="phoneNumber"
                type="tel"
                autoComplete="tel"
                rules={{
                  // Optional field; when present it must be a plausible number
                  // in ANY common format — "+91 93130 26530" included. The old
                  // /^\d{10}$/ rejected every formatted number.
                  validate: (value: unknown) =>
                    !value ||
                    isPlausiblePhone(String(value)) ||
                    PHONE_ERROR_MESSAGE,
                }}
                error={errors.phoneNumber?.message}
                register={register}
              />
              <InputField
                label="Subject *"
                name="subject"
                type="text"
                required
                rules={{ required: "Subject is required" }}
                error={errors.subject?.message}
                register={register}
              />
            </div>
            <div>
              <label
                htmlFor="message"
                className="mb-2 block text-sm font-medium"
              >
                Message *
              </label>
              <Textarea
                id="message"
                aria-required="true"
                aria-invalid={errors.message ? "true" : undefined}
                aria-describedby={errors.message ? "message-error" : undefined}
                {...register("message", {
                  required: "Message is required",
                  minLength: {
                    value: 10,
                    message: "Message must be at least 10 characters",
                  },
                })}
                className={`min-h-[150px] ${
                  errors.message ? "border-destructive-accent" : ""
                }`}
              />
              {errors.message && (
                <p
                  id="message-error"
                  role="alert"
                  className="mt-1 text-sm text-destructive-accent"
                >
                  {errors.message.message}
                </p>
              )}
            </div>
            <div
              aria-hidden="true"
              className="absolute -left-[9999px] h-px w-px overflow-hidden"
            >
              <label htmlFor="website">Website</label>
              <input
                id="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...register("website")}
              />
            </div>
            <div className="flex justify-center">
              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="w-full bg-primary-solid text-white hover:bg-primary-solid/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? "Processing..." : "Send Message"}
              </Button>
            </div>

            {/* Status Messages — wrapped in a ref so useEffect can scroll
                whichever state renders into view. */}
            {submitStatus === "success-sent" && (
              <div
                ref={statusBannerRef}
                role="status"
                aria-live="polite"
                className="rounded-md border-2 border-green-500/50 bg-green-50 p-4 text-center text-green-700 shadow-lg dark:border-green-400/40 dark:bg-green-900/30 dark:text-green-300"
              >
                <span className="text-lg">✅</span>{" "}
                <span className="font-semibold">Message sent.</span> I&apos;ll
                reply from{" "}
                <span className="font-medium">{CONTACT_INFO.EMAIL}</span> within
                a day or two.
              </div>
            )}
            {submitStatus === "success-fallback" && (
              <div
                ref={statusBannerRef}
                role="status"
                aria-live="polite"
                className="rounded-md border-2 border-amber-400/50 bg-amber-50 p-4 text-center text-amber-800 shadow-lg dark:border-amber-400/40 dark:bg-amber-900/30 dark:text-amber-300"
              >
                ✉️ Your default email client should open with the message
                pre-filled. If it doesn&apos;t, email me directly at{" "}
                {CONTACT_INFO.EMAIL}.
              </div>
            )}
            {submitStatus === "rate-limited" && (
              <div
                ref={statusBannerRef}
                role="status"
                aria-live="polite"
                className="rounded-md border-2 border-amber-400/50 bg-amber-50 p-4 text-center text-amber-800 shadow-lg dark:border-amber-400/40 dark:bg-amber-900/30 dark:text-amber-300"
              >
                ⏳ You&apos;ve sent several messages in a short window. Please
                wait a bit and try again, or email me directly at{" "}
                {CONTACT_INFO.EMAIL}.
              </div>
            )}
            {submitStatus === "error" && (
              <div
                ref={statusBannerRef}
                role="alert"
                aria-live="assertive"
                className="rounded-md border-2 border-red-500/50 bg-red-50 p-4 text-center text-red-700 shadow-lg dark:border-red-400/40 dark:bg-red-900/30 dark:text-red-300"
              >
                ❌ Something went wrong sending your message. Please try again
                or email me directly at {CONTACT_INFO.EMAIL}.
              </div>
            )}

            <p className="text-center text-sm text-muted-foreground">
              Prefer email? Reach me directly at{" "}
              <a
                href={`mailto:${CONTACT_INFO.EMAIL}`}
                className="font-medium text-primary hover:underline"
              >
                {CONTACT_INFO.EMAIL}
              </a>
              .
            </p>
          </form>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default ContactContent;
