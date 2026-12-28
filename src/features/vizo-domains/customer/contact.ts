import { z } from "zod";

const required = (label: string) => z.string().trim().min(1, `${label} is required.`).max(120, `${label} is too long.`);

/** Phone uses the registrar's "+CC.NUMBER" form, which the API also accepts in fixture mode. */
export function contactSchema(rules: { countries: string[]; companyRequired: boolean }) {
  return z.object({
    first: required("First name"),
    last: required("Last name"),
    email: z.string().trim().max(254, "Email address is too long.").pipe(z.email("Enter a valid email address.")),
    calling: z.string().trim().regex(/^\+?[1-9][0-9]{0,2}$/, "Enter a calling code such as 250."),
    phone: z.string().trim().transform((value) => value.replace(/[\s().-]/g, "").replace(/^0/, "")).pipe(z.string().regex(/^[0-9]{5,14}$/, "Enter the phone number using digits only.")),
    country: z.string().regex(/^[A-Z]{2}$/, "Choose a country.").refine((code) => !rules.countries.length || rules.countries.includes(code), "This extension is not available to owners in this country."),
    state: required("Province or state"),
    city: required("City"),
    postal: z.string().trim().max(120, "Postal code is too long."),
    address: required("Street address"),
    company: rules.companyRequired ? required("Organisation") : z.string().trim().max(120, "Organisation is too long."),
  }).refine((value) => value.calling.replace("+", "") !== "250" || /^[27][0-9]{8}$/.test(value.phone), { path: ["phone"], message: "Enter a Rwandan number with 9 digits, for example 788 123 456." });
}

export type ContactInput = z.input<ReturnType<typeof contactSchema>>;
export type Contact = z.output<ReturnType<typeof contactSchema>>;

export const emptyContact: ContactInput = { first: "", last: "", email: "", calling: "250", phone: "", country: "RW", state: "", city: "", postal: "", address: "", company: "" };

export function contactPayload(contact: Contact) {
  const { calling, phone, company, ...rest } = contact;
  return { ...rest, phone: `+${calling.replace("+", "")}.${phone}`, ...(company ? { company } : {}) };
}
