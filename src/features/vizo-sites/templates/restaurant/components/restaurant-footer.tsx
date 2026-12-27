import {
  safeLink,
  type WebsiteContent,
} from "../../../content";

const days = [
  "Sunday", "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday", "Sunday",
];

export function RestaurantFooter({
  content,
  prefix,
}: {
  content: WebsiteContent;
  prefix: string;
}) {
  const phone = content.contact.phone?.replace(/[ ().-]/g, "");
  const whatsapp = content.contact.whatsapp?.replace(/\D/g, "");
  const email = content.contact.email;

  return (
    <footer
      id={`${prefix}-contact`}
      className="bg-stone-950 text-stone-100"
    >
      <div className="mx-auto grid max-w-7xl gap-10
        px-6 py-12 @3xl:grid-cols-3 @3xl:px-10">

        <div>
          <h2 className="font-serif text-2xl font-bold">
            {content.business.name}
          </h2>

          <p className="mt-4 text-sm leading-relaxed
            text-stone-300">
            {content.business.description}
          </p>
        </div>

        <div>
          <h3 className="mb-4 font-semibold">Visit us</h3>

          {content.locations.map(location => {
            const address = [...new Set([
              location.address.street_address,
              location.address.sector,
              location.address.city,
              location.address.district,
              location.address.country,
            ].filter(Boolean))].join(", ");

            const maps = safeLink(location.google_maps_url);

            return (
              <div key={location.public_id} className="mb-6">
                <p className="font-medium">{location.name}</p>
                <p className="mt-2 text-sm text-stone-300">
                  {address}
                </p>

                {maps && (
                  <a href={maps} target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex text-sm underline">
                    Get directions
                  </a>
                )}

                <div className="mt-4 space-y-2 text-sm">
                  {location.opening_hours.map(day => (
                    <div key={day.day_of_week}
                      className="flex justify-between gap-4
                        text-stone-300">
                      <span>{days[day.day_of_week]}</span>
                      <span>
                        {day.is_closed ? "Closed" :
                          day.periods.map(period =>
                            `${period.opens_at?.slice(0, 5) || ""}
                             – ${period.closes_at?.slice(0, 5) || ""}`
                          ).join(", ")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <h3 className="mb-4 font-semibold">
            Get in touch
          </h3>

          <div className="space-y-4 break-words text-sm">

            {email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && (
              <a className="block hover:underline"
                href={`mailto:${email}`}>
                {email}
              </a>
            )}

            {phone && /^\+?\d{6,15}$/.test(phone) && (
              <a className="block hover:underline"
                href={`tel:${phone}`}>
                {content.contact.phone}
              </a>
            )}

            {whatsapp && /^\d{7,15}$/.test(whatsapp) && (
              <a className="inline-flex rounded-full
                bg-white px-5 py-3 font-semibold text-stone-950"
                href={`https://wa.me/${whatsapp}`}
                target="_blank" rel="noopener noreferrer">
                Contact on WhatsApp
              </a>
            )}
          </div>

          {!Array.isArray(content.social_links) && (
            <div className="mt-6 flex flex-wrap gap-4 text-sm">
              {Object.entries(content.social_links)
                .map(([platform, url]) => {
                  const href = safeLink(url);
                  return href ? (
                    <a key={platform} href={href}
                      target="_blank" rel="noopener noreferrer"
                      className="capitalize hover:underline">
                      {platform}
                    </a>
                  ) : null;
                })}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-white/10
        px-5 py-5 text-center text-xs text-stone-400">
        © {content.business.name}. All rights reserved.
      </div>
    </footer>
  );
}
