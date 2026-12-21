"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { StaticImageData } from "next/image";
import WordmarkCardHero from "@/components/ui/wordmark-card-hero";
import { Icon, Logo, type IconName } from "@/components/shared/momcare-ui";
import childVaccination from "@/assets/child-vaccination.png";
import ethiopianMotherAndBaby from "@/assets/ethiopian-mother-and-baby.jpg";
import infantCare from "@/assets/infant-care.png";
import infantFeeding from "@/assets/infant-feeding.png";
import infantPortrait from "@/assets/infant-portrait.png";
import motherAndChildOutdoors from "@/assets/mother-and-child-outdoors.png";
import motherCarryingChild from "@/assets/mother-carrying-child.png";
import pregnancyRest from "@/assets/pregnancy-rest.png";
import week28Baby from "@/assets/week-28-baby.png";

function RealPhotoPlaceholder({ className = "", brief, position, src, alt }: { className?: string; brief: string; position: string; src?: string | StaticImageData; alt?: string }) {
  return <div className={`real-photo ${src ? "has-image" : ""} ${className}`} role={src ? undefined : "img"} aria-label={src ? undefined : `Photography placeholder: ${brief}`}>
    {src && <img src={typeof src === "string" ? src : src.src} alt={alt ?? brief}/>}
    <span className="real-photo-index">{position}</span>
    {!src && <div><Icon name="file" size={15}/><small>Licensed photography placeholder</small><b>{brief}</b><p>Replace only with a verified, permissioned photograph and retain required attribution.</p></div>}
  </div>;
}

function StoryTurn({ chapter, line }: { chapter: string; line: string }) {
  return <div className="story-turn" aria-hidden="true"><span/><p>{chapter}</p><i/><b>{line}</b><span/></div>;
}

function TaglineReveal() {
  const words = "One private place for the questions, records, and care that change with every chapter.".split(" ");
  return <section className="tagline-reveal landing-reveal" aria-label="MomCare promise">
    <p>{words.map((word,index)=><span key={`${word}-${index}`} style={{ "--word-order": index } as CSSProperties}>{word} </span>)}</p>
  </section>;
}

const milestoneStories = [
  { age: "Newborn", label: "Feeding & bonding", src: ethiopianMotherAndBaby, alt: "Mother holding her newborn close", note: "The earliest days can be quiet, demanding, and new. Keep feeding notes and questions close without turning them into a score." },
  { age: "6 months", label: "Nutrition begins", src: infantFeeding, alt: "Baby beginning complementary feeding", note: "As complementary feeding begins, follow age-based guidance while keeping milk feeds and your baby’s individual needs in view." },
  { age: "9 months", label: "Vaccination reminder", src: childVaccination, alt: "Child receiving a routine vaccination from a healthcare professional", note: "Keep personal vaccination notes and reference schedules together, then confirm timing with a qualified healthcare professional." },
  { age: "12 months", label: "Movement & language", src: infantPortrait, alt: "Alert baby looking toward the camera", note: "Notice new gestures, sounds, and movement in your own words. Development unfolds differently for every child." },
  { age: "24 months", label: "Everyday care", src: infantCare, alt: "Caregiver gently caring for a baby during a diaper change", note: "Daily routines become part of the family story—from meals and sleep to play, comfort, and growing independence." },
];

function MilestoneBook() {
  const [page, setPage] = useState(0);
  const [turn, setTurn] = useState<{ target: number; direction: "next" | "previous" } | null>(null);
  const story = milestoneStories[page];
  const turnPage = (nextPage: number) => {
    if (nextPage === page || turn) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPage(nextPage);
      return;
    }
    setTurn({ target: nextPage, direction: nextPage > page ? "next" : "previous" });
  };
  const finishTurn = () => {
    if (!turn) return;
    setPage(turn.target);
    setTurn(null);
  };
  const targetStory = turn ? milestoneStories[turn.target] : null;

  return <div className="milestone-book landing-reveal">
    <div className="book-stage">
      <span className="book-cover" aria-hidden="true"/>
      <article className="book-spread-sheet">
        <div className="book-leaf book-leaf-left">
          <RealPhotoPlaceholder position={String(page + 1).padStart(2,"0")} brief={story.label} src={story.src} alt={story.alt}/>
          <span className="page-number">{page * 2 + 1}</span>
        </div>
        <div className="book-leaf book-leaf-right">
          <div className="book-sheet-copy">
          <small>Chapter {page + 1} of {milestoneStories.length}</small>
          <span>{story.age}</span>
          <h3>{story.label}</h3>
          <p>{story.note}</p>
          <button onClick={() => turnPage(Math.min(page + 1, milestoneStories.length - 1))} disabled={page === milestoneStories.length - 1}>Turn the page <Icon name="arrow" size={15}/></button>
          </div>
          <button className="page-corner-turn" onClick={() => turnPage(Math.min(page + 1, milestoneStories.length - 1))} disabled={page === milestoneStories.length - 1} aria-label="Turn to the next milestone"/>
          <span className="page-number">{page * 2 + 2}</span>
        </div>
      </article>
      {turn && targetStory && <div className={`turning-leaf turning-${turn.direction}`} onAnimationEnd={finishTurn} aria-hidden="true">
        <div className="turn-face turn-front">
          {turn.direction === "next"
            ? <div className="turn-face-copy"><small>{story.age}</small><h3>{story.label}</h3><p>{story.note}</p></div>
            : <RealPhotoPlaceholder position="" brief={story.label} src={story.src} alt=""/>}
        </div>
        <div className="turn-face turn-back">
          {turn.direction === "next"
            ? <RealPhotoPlaceholder position="" brief={targetStory.label} src={targetStory.src} alt=""/>
            : <div className="turn-face-copy"><small>{targetStory.age}</small><h3>{targetStory.label}</h3><p>{targetStory.note}</p></div>}
        </div>
      </div>}
      <span className="book-gutter" aria-hidden="true"/>
    </div>
    <div className="book-controls">
      <button onClick={() => turnPage(Math.max(page - 1, 0))} disabled={page === 0 || !!turn} aria-label="Previous milestone"><Icon name="arrow" size={16}/></button>
      <div><span style={{ width: `${((page + 1) / milestoneStories.length) * 100}%` }}/></div>
      <b>{String(page + 1).padStart(2,"0")} / {String(milestoneStories.length).padStart(2,"0")}</b>
      <button onClick={() => turnPage(Math.min(page + 1, milestoneStories.length - 1))} disabled={page === milestoneStories.length - 1 || !!turn} aria-label="Next milestone"><Icon name="arrow" size={16}/></button>
    </div>
  </div>;
}

export default function LandingPage({ onEnter, onSignIn, onSignUp }: { onEnter: () => void; onSignIn: () => void; onSignUp: () => void }) {
  const [headerScrolled, setHeaderScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    let scrollFrame = 0;
    const handleScroll = () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        setHeaderScrolled(window.scrollY > 36);
        scrollFrame = 0;
      });
    };
    const elements = document.querySelectorAll(".landing-reveal, .story-turn");
    const sections = document.querySelectorAll("#home, #journey, #services, #baby-care, #about");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveSection(entry.target.id);
      });
    }, { rootMargin: "-32% 0px -58% 0px", threshold: 0 });

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    elements.forEach((element) => observer.observe(element));
    sections.forEach((section) => sectionObserver.observe(section));
    return () => {
      observer.disconnect();
      sectionObserver.disconnect();
      window.removeEventListener("scroll", handleScroll);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    };
  }, []);

  return <div className="editorial-landing">
    <header className={`editorial-nav ${headerScrolled ? "is-scrolled" : ""}`}>
      <a href="#home" aria-label="MomCare home"><Logo/></a>
      <nav aria-label="Landing page sections">
        {[["home","Home"],["journey","Care journey"],["services","What we do"],["baby-care","Baby care"],["about","Find support"]].map(([id,label])=><a key={id} className={activeSection===id?"active":""} href={`#${id}`}>{label}</a>)}
      </nav>
      <div><button onClick={onSignIn} className="nav-signin">Sign In</button><button onClick={onSignUp} className="nav-start">Get Started <Icon name="arrow" size={13}/></button></div>
    </header>

    <main>
      <WordmarkCardHero
        word="MOMCARE"
        lines={["MOM", "CARE"]}
        note="Pregnancy planning, recovery notes, infant care logs, and trusted local support kept together in one private care space."
        ctaLabel="Enter your care space"
        ctaHref="#journey"
        onCtaClick={onEnter}
        cards={[
          { name: "Pregnancy", role: "Stage-aware care", place: "Before birth", photo: pregnancyRest },
          { name: "Postpartum", role: "Recovery & wellbeing", place: "After birth", photo: ethiopianMotherAndBaby },
          { name: "Baby care", role: "Little milestones", place: "Birth to age 2", photo: motherAndChildOutdoors },
          { name: "Local support", role: "Care close to home", place: "Addis Ababa", photo: motherCarryingChild },
        ]}
        field="#FFF8F4"
        type="#A65C83"
        height="100svh"
      />

      <StoryTurn chapter="Chapter one" line="Before you meet"/>
      <section id="journey" className="flow-journey">
        <header className="flow-heading landing-reveal"><p>01 · The motherhood journey</p><h2>Care that changes<br/><i>as life changes.</i></h2><span>Three seasons, connected by one continuous thread of trusted support.</span></header>
        <div className="textile-path" aria-hidden="true"><span/><i/><i/><i/></div>
        <article className="flow-stage pregnancy-stage landing-reveal"><RealPhotoPlaceholder position="03" brief="Pregnant woman resting at home" src={pregnancyRest} alt="Pregnant woman resting at home during pregnancy"/><div><small>Pregnancy · Week by week</small><h3>Growing together<br/>before you meet</h3><p>Pregnancy information, baby development, maternal health education, and appointment preparation held in one calm place.</p><button onClick={onEnter}>Follow your pregnancy <Icon name="arrow" size={15}/></button></div></article>
        <article className="flow-stage postpartum-stage landing-reveal"><div><small>Postpartum · Recovery</small><h3>Care for the mother<br/>who has just arrived, too.</h3><p>Recovery guidance, emotional wellness support, and maternal care resources that make room for your needs alongside your baby’s.</p><button onClick={onEnter}>Explore recovery support <Icon name="arrow" size={15}/></button></div><RealPhotoPlaceholder position="04" brief="Mother holding her newborn at home" src={ethiopianMotherAndBaby} alt="Ethiopian mother holding her newborn close in a sunlit home"/></article>
        <article className="flow-stage baby-stage landing-reveal"><RealPhotoPlaceholder position="05" brief="Mother carrying her baby outdoors" src={motherAndChildOutdoors} alt="Mother smiling while carrying her baby close in a colorful wrap"/><div><small>Birth to 24 months</small><h3>Little days become<br/>a lifetime of firsts.</h3><p>Age-based development, vaccination reminders, nutrition information, and gentle infant-care guidance for the first two years.</p><button onClick={onEnter}>See baby care <Icon name="arrow" size={15}/></button></div></article>
      </section>

      <StoryTurn chapter="Chapter two" line="Care becomes a daily rhythm"/>
      <section id="services" className="feature-editorial">
        <header className="feature-title landing-reveal"><p>02 · What MomCare helps you do</p><h2>Keep the practical parts of care<br/><i>clear and close.</i></h2></header>
        <div className="feature-collage">
          <article className="feature-lead landing-reveal"><span>Your care space</span><Icon name="pregnancy" size={27}/><h3>See what matters at your stage—without searching through everything else.</h3><p>Appointments, personal notes, week-based pregnancy information, recovery reflections, and infant-care history stay connected.</p></article>
          <article className="feature-photo-block landing-reveal"><RealPhotoPlaceholder position="06" brief="Mother carrying her child through an open landscape" src={motherCarryingChild} alt="Mother carrying her child while walking through a green rural landscape"/></article>
          <article className="feature-type tall landing-reveal"><Icon name="pregnancy"/><small>Track</small><h3>Pregnancy & postpartum</h3><p>Keep appointments, notes, and stage-aware information connected.</p></article>
          <article className="feature-type rust landing-reveal"><Icon name="heart"/><small>Notice</small><h3>Emotional wellness</h3><p>Private mood check-ins in your own words, never reduced to a score.</p></article>
          <article className="feature-type wide landing-reveal"><div><Icon name="bell"/><small>Remember</small><h3>Appointments & vaccinations</h3></div><p>Gentle reminders for the moments that matter, timed to your care journey.</p></article>
          <article className="feature-type resource landing-reveal"><Icon name="book"/><small>Learn</small><h3>Clear, traceable resources</h3><p>See where health information came from and when it was reviewed.</p></article>
        </div>
      </section>

      <TaglineReveal/>

      <section className="companion-section">
        <RealPhotoPlaceholder className="companion-photo" position="07" brief="Baby being gently fed" src={infantFeeding} alt="Caregiver gently feeding a baby with a spoon"/>
        <div className="companion-copy landing-reveal"><p>03 · Clear information for everyday care</p><h2>Questions arrive<br/><i>in ordinary moments.</i></h2><span>MomCare explains general maternal and infant-care information in plain language, with the source and review date always visible.</span>
          <div className="conversation-flow"><div className="question">How do I begin complementary feeding?</div><div className="answer"><Icon name="book" size={15}/><p>Start with age-appropriate foods and textures while continuing milk feeds. A qualified professional can help with your baby’s individual needs.<small><Icon name="shield" size={11}/> WHO infant feeding guidance · source visible</small></p></div></div>
          <button onClick={onEnter}>Browse trusted guidance <Icon name="arrow" size={15}/></button>
        </div>
      </section>

      <section className="wellbeing-section">
        <div className="wellbeing-copy landing-reveal"><p>04 · Your well-being matters</p><h2>The mother’s heart<br/>belongs in the story.</h2><span>Take a private moment to notice how you are arriving today. MomCare supports reflection and helps you find professional support when you need it.</span>
          <div className="mood-line">{["Steady","Tender","Tired","Hopeful","Bright","Quiet","Supported"].map((mood,index)=><button key={mood} className={index===4?"active":""}><i/>{mood}<small>{12+index} Jun</small></button>)}</div>
        </div>
        <RealPhotoPlaceholder position="08" brief="Mother and baby sharing a quiet outdoor moment" src={motherAndChildOutdoors} alt="Mother holding her baby close outdoors"/>
      </section>

      <StoryTurn chapter="Chapter three" line="Small moments become milestones"/>
      <section id="baby-care" className="milestones-section">
        <header className="milestone-title landing-reveal"><p>05 · Little milestones, big moments</p><h2>Growing is a journey,<br/><i>not a race.</i></h2><span>Follow age-based care information from the first weeks to the second birthday.</span></header>
        <MilestoneBook/>
      </section>

      <StoryTurn chapter="Chapter four" line="The circle of care grows wider"/>
      <section id="about" className="community-section">
        <div className="support-directory landing-reveal">
          <div className="support-directory-head"><div><small>Addis Ababa</small><h3>Care near home</h3></div><Icon name="map" size={22}/></div>
          {[
            ["Hospital","St. Paul’s Hospital Millennium Medical College","Gulele · Maternal care and pediatrics","map"],
            ["Lactation support","Bloom Lactation Support","Bole · Education and home visits","heart"],
            ["Family support","Selam Family Support","Kirkos · Household help and childcare","users"],
          ].map(([type,name,detail,icon])=><article key={name}><span><Icon name={icon as IconName} size={16}/></span><div><small>{type}</small><b>{name}</b><p>{detail}</p></div><Icon name="arrow" size={15}/></article>)}
          <p className="directory-note"><Icon name="shield" size={13}/> Listings are reviewed by MomCare administrators. Availability is confirmed directly with each provider.</p>
        </div>
        <div className="community-copy landing-reveal"><p>06 · A community that supports you</p><h2>Care is stronger<br/><i>when it is connected.</i></h2><span>Find verified professionals, facilities, and maternal services close to home—without exposing your private journal or baby-care logs.</span><RealPhotoPlaceholder position="14" brief="A child receiving preventive care" src={childVaccination} alt="Healthcare professional giving a child a routine vaccination"/><button onClick={onEnter}>Find care near you <Icon name="arrow" size={15}/></button></div>
      </section>

      <section className="faq-section" aria-labelledby="faq-title">
        <header className="faq-heading landing-reveal"><p>Questions before you begin</p><h2 id="faq-title">What families usually want to know</h2></header>
        <div className="faq-list landing-reveal">
          {[
            ["Is MomCare a medical service?","No. MomCare supports education and personal organization. It does not diagnose, prescribe, or replace care from a qualified healthcare professional."],
            ["Who can use the private care space?","Mothers and caregivers can use stage aware pregnancy, postpartum, infant care, and pregnancy loss support experiences."],
            ["Are personal notes shared with providers?","No. Personal journals and care logs remain private. Directory providers do not receive access to them."],
            ["Where does the health information come from?","Educational guidance shows its source and review date so you can understand where the information came from."],
            ["Can I change the care stage later?","Yes. The care space can adapt as needs change, without mixing irrelevant prompts into a more sensitive stage."],
            ["What should I do in an emergency?","Contact a qualified healthcare professional or local emergency service. MomCare is not an emergency or clinical decision service."],
          ].map(([question,answer])=><details key={question}><summary>{question}<Icon name="plus" size={18}/></summary><p>{answer}</p></details>)}
        </div>
      </section>

      <section className="closing-section">
        <RealPhotoPlaceholder position="15" brief="Mother carrying her child through a green landscape" src={motherCarryingChild} alt="Mother carrying her child while walking through a sunlit green landscape"/>
        <div><p>Begin where you are</p><h2>Because Every Mother<br/>Deserves to Feel <i>Supported.</i></h2><span>Begin your motherhood journey with a companion that cares for you and your little one.</span><button onClick={onEnter}>Join MomCare <Icon name="arrow" size={17}/></button></div>
      </section>
    </main>
    <footer className="editorial-footer">
      <div><Logo/><p>Care, held together.</p></div>
      <nav><b>Explore</b><a href="#journey">Motherhood journey</a><a href="#services">Services</a><a href="#about">About MomCare</a></nav>
      <nav><b>Support</b><a href="#services">Find care</a><a href="#about">Safety & trust</a><a href="mailto:hello@momcare.example">Contact</a></nav>
      <div id="privacy" className="footer-note"><Icon name="shield" size={15}/><p>MomCare supports education and organization. It does not replace qualified clinical care.</p><span>Addis Ababa · Ethiopia · Privacy first</span></div>
    </footer>
  </div>;
}
