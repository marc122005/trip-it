import { ArrowRight, MessageCircle } from "lucide-react";

import { Button } from "~/components/ui/button";
import { SOCIAL } from "~/data/content";
import { SITE } from "~/lib/site";

import { Reveal } from "./reveal";


// SOCIAL.whatsapp


export function Cta() {
  return (
    <section id="request" className="scroll-mt-0 bg-primary py-20 text-primary-foreground sm:py-28 lg:py-32">
      <div className="container-x">
        <Reveal>
          <h2 className="display-1 max-w-[15ch] text-[clamp(3rem,9vw,7rem)]">Plan the trip they will talk about.</h2>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-primary-foreground text-primary hover:bg-primary-foreground/85">
              {/* Email if NEXT_PUBLIC_CONTACT_EMAIL is set, otherwise the Instagram profile. */}
              <a
                href={SITE.contactEmail ? `mailto:${SITE.contactEmail}?subject=Request%20a%20trip` : SOCIAL.instagram}
                {...(SITE.contactEmail ? {} : { target: "_blank", rel: "noopener noreferrer" })}
              >
                Request a trip <ArrowRight />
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
