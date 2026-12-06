import { ArrowRight, MessageCircle } from "lucide-react";

import { Button } from "~/components/ui/button";
import { SOCIAL } from "~/data/content";
import { linkProps } from "~/lib/content/format";
import { getSection } from "~/lib/content/queries";
import { SITE } from "~/lib/site";

import { Reveal } from "./reveal";

/** Default "Request a trip" target: email if NEXT_PUBLIC_CONTACT_EMAIL is set, otherwise the Instagram profile. */
function defaultRequestLink() {
  return SITE.contactEmail
    ? { href: `mailto:${SITE.contactEmail}?subject=Request%20a%20trip` }
    : linkProps(SOCIAL.instagram);
}

export async function Cta() {
  const copy = await getSection("cta");
  if (!copy) return null;

  const request = copy.cta_link ? linkProps(copy.cta_link) : defaultRequestLink();

  return (
    <section id="request" className="scroll-mt-0 bg-primary py-20 text-primary-foreground sm:py-28 lg:py-32">
      <div className="container-x">
        <Reveal>
          <h2 className="display-1 max-w-[15ch] text-[clamp(3rem,9vw,7rem)]">{copy.title}</h2>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-primary-foreground text-primary hover:bg-primary-foreground/85">
              <a {...request}>
                {copy.cta_text ?? "Request a trip"} <ArrowRight />
              </a>
            </Button>
            {SOCIAL.whatsapp && (
              <Button asChild size="lg" variant="outline-ink">
                <a href={SOCIAL.whatsapp} target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> WhatsApp us
                </a>
              </Button>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
