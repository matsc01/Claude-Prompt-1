const env = import.meta.env;

const email =
  env.VITE_BUSINESS_EMAIL ||
  "gglegacyx26@gmail.com";

const phone =
  env.VITE_BUSINESS_PHONE ||
  "071 977 4828";

const whatsapp =
  env.VITE_BUSINESS_WHATSAPP ||
  "27719774828";

const website = (
  env.VITE_WEBSITE_URL ||
  "https://gg-legacyx-prompt1.web.app"
).replace(/\/+$/, "");

export const BUSINESS = Object.freeze({
  name: "GG LegacyX",
  email,
  phone,
  whatsapp,
  website,
  emailUrl: `mailto:${email}`,
  whatsappUrl: `https://wa.me/${whatsapp}`,
  serviceArea: "South Africa (Remote)",
});

export default BUSINESS;