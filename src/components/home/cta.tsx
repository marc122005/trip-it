import { ArrowRight, MessageCircle } from "lucide-react";

import { Button } from "~/components/ui/button";
import { SOCIAL } from "~/data/content";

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
              <a href="mailto:hello@tripit.eg?subject=Request%20a%20trip">
                Request a trip <ArrowRight />
              </a>
            </Button>
            <Button asChild size="lg" variant="outline-ink">
              <a href={SOCIAL.whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle /> WhatsApp us
              </a>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
