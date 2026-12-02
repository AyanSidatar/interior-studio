import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { postLead } from "../api";

export const PROJECT_TYPES = [
  ["residential", "Home / residential"],
  ["kitchen-bath", "Kitchen or bathroom"],
  ["commercial", "Office or commercial"],
  ["hospitality", "Café, restaurant or hotel"],
  ["renovation", "Renovation & remodel"],
  ["not-sure", "Not sure yet"],
];

const BUDGETS = [
  ["", "Prefer not to say"],
  ["under-2l", "Under ₹2 lakh"],
  ["2l-5l", "₹2–5 lakh"],
  ["5l-15l", "₹5–15 lakh"],
  ["15l-plus", "₹15 lakh+"],
];

const EMPTY = {
  name: "",
  email: "",
  phone: "",
  city: "",
  project_type: "not-sure",
  budget: "",
  message: "",
  website: "", // honeypot, hidden from people
};

export default function LeadForm({
  title = "Book a free consultation",
  sourcePath = "/contact",
  defaultProjectType = "not-sure",
}) {
  const [form, setForm] = useState({ ...EMPTY, project_type: defaultProjectType });
  const [status, setStatus] = useState("idle"); // idle | sending | done | error
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});

  function update(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setStatus("sending");
    setErrors({});
    try {
      const res = await postLead({ ...form, source_path: sourcePath });
      setStatus("done");
      setMessage(res.detail);
      setForm({ ...EMPTY, project_type: defaultProjectType });
    } catch (err) {
      setStatus("error");
      setErrors(err.fields ?? {});
      setMessage(err.message || "Something went wrong. Please try again.");
    }
  }

  const fieldError = (name) => errors[name]?.[0];

  return (
    <div className="card relative overflow-hidden p-6 md:p-10">
      <AnimatePresence mode="wait">
        {status === "done" ? (
          <motion.div
            key="done"
            role="status"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="py-10 text-center"
          >
            <motion.svg
              viewBox="0 0 64 64"
              className="mx-auto h-16 w-16 text-accent"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <motion.circle cx="32" cy="32" r="28" />
              <motion.path d="M20 33 l8 8 16-18" />
            </motion.svg>
            <h3 className="mt-6 font-display text-4xl">Thank you</h3>
            <p className="mt-3 text-muted">{message}</p>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={onSubmit}
            noValidate
            aria-labelledby="lead-form-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <h2 id="lead-form-title" className="font-display text-4xl">
              {title}
            </h2>
            <p className="mt-2 text-sm text-muted">
              Tell us a little about your space. We reply within one business day.
            </p>

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              <Field label="Full name *" name="name" value={form.name} onChange={update} error={fieldError("name")} autoComplete="name" required />
              <Field label="Email *" name="email" type="email" value={form.email} onChange={update} error={fieldError("email")} autoComplete="email" required />
              <Field label="Phone" name="phone" type="tel" value={form.phone} onChange={update} error={fieldError("phone")} autoComplete="tel" />
              <Field label="City" name="city" value={form.city} onChange={update} error={fieldError("city")} autoComplete="address-level2" />
              <Field label="What do you need?" name="project_type" as="select" options={PROJECT_TYPES} value={form.project_type} onChange={update} error={fieldError("project_type")} />
              <Field label="Budget (optional)" name="budget" as="select" options={BUDGETS} value={form.budget} onChange={update} error={fieldError("budget")} />
              <div className="sm:col-span-2">
                <Field label="Tell us about your project *" name="message" as="textarea" value={form.message} onChange={update} error={fieldError("message")} required />
              </div>
            </div>

            {/* Hidden from people and screen readers. Bots tend to fill it in. */}
            <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
              <label>
                Leave this field empty
                <input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={update} />
              </label>
            </div>

            {status === "error" && !Object.keys(errors).length && (
              <p role="alert" className="mt-4 text-sm text-red-400">{message}</p>
            )}

            <motion.button
              type="submit"
              disabled={status === "sending"}
              whileTap={{ scale: 0.97 }}
              className="btn-primary mt-8 w-full sm:w-auto disabled:opacity-60"
            >
              {status === "sending" ? "Sending…" : "Send enquiry"}
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ label, name, error, as = "input", options = [], ...props }) {
  const id = `field-${name}`;
  const common = {
    id,
    name,
    className:
      "mt-2 w-full rounded-xl border border-line bg-canvas px-4 py-3 text-fg transition-all duration-300 placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/20",
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    ...props,
  };

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {as === "select" ? (
        <select {...common}>
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      ) : as === "textarea" ? (
        <textarea rows={4} {...common} />
      ) : (
        <input {...common} />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
