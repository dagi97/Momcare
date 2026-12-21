// Seed data: empty database factory + curated reference content.
// All user records start empty — mothers create their own.
// Reference content (articles, sources, facilities, providers) is
// administrator-curated synthetic demo data for the academic project.

import type { MomCareDatabase, EducationalArticle, KnowledgeSource, HealthcareFacility, ServiceProvider } from "./types";
import { addDays, todayIso } from "./dates";

export function emptyDatabase(): MomCareDatabase {
  return {
    users: [],
    motherProfiles: [],
    pregnancies: [],
    outcomes: [],
    postpartumProfiles: [],
    infants: [],
    appointments: [],
    bookings: [],
    symptomLogs: [],
    weightLogs: [],
    journalEntries: [],
    checkIns: [],
    selfCareItems: [],
    feedingLogs: [],
    sleepLogs: [],
    diaperLogs: [],
    growthRecords: [],
    vaccinationRecords: [],
    milestoneRecords: [],
    reminders: [],
    notifications: [],
    facilities: seedFacilities(),
    serviceProviders: seedProviders(),
    articles: seedArticles(),
    knowledgeSources: seedSources(),
    aiConversations: [],
    profileInvitations: [],
    profileCollaborators: [],
    collaborationAudit: [],
  };
}

// ---------- Knowledge sources (admin-curated, authoritative) ----------

function seedSources(): KnowledgeSource[] {
  return [
    { id: "src-who-anc", title: "WHO recommendations on antenatal care for a positive pregnancy experience", organization: "World Health Organization", url: "https://www.who.int/publications/i/item/9789241549912", lastReviewed: "2025-01-15", topics: ["pregnancy", "antenatal", "nutrition", "warning signs"] },
    { id: "src-who-postpartum", title: "WHO recommendations on postnatal care of the mother and newborn", organization: "World Health Organization", url: "https://www.who.int/publications/i/item/9789241506669", lastReviewed: "2025-01-15", topics: ["postpartum", "recovery", "newborn care"] },
    { id: "src-unicef-feeding", title: "Infant and young child feeding", organization: "UNICEF", url: "https://www.unicef.org/parenting/infant-young-child-feeding", lastReviewed: "2025-02-01", topics: ["feeding", "breastfeeding", "infant care"] },
    { id: "src-who-immunization", title: "Immunization coverage and schedules", organization: "World Health Organization", url: "https://www.who.int/news-room/fact-sheets/detail/immunization-coverage", lastReviewed: "2025-02-01", topics: ["vaccination", "immunization", "infant care"] },
    { id: "src-cdc-milestones", title: "Developmental milestones", organization: "Centers for Disease Control and Prevention", url: "https://www.cdc.gov/ncbddd/actearly/milestones/", lastReviewed: "2025-02-01", topics: ["milestones", "development", "infant care"] },
    { id: "src-who-maternal-mental", title: "Maternal mental health", organization: "World Health Organization", url: "https://www.who.int/news-room/fact-sheets/detail/maternal-mental-health", lastReviewed: "2025-01-20", topics: ["wellbeing", "mental health", "postpartum"] },
    { id: "src-fmo-hcp-et", title: "Ethiopian Federal Ministry of Health — maternal health services", organization: "Federal Ministry of Health, Ethiopia", lastReviewed: "2025-01-20", topics: ["pregnancy", "postpartum", "facilities", "ethiopia"] },
    { id: "src-march-of-dimes", title: "Pregnancy loss and grief support", organization: "March of Dimes", url: "https://www.marchofdimes.org/find-support/topics/pregnancy-loss", lastReviewed: "2025-01-20", topics: ["pregnancy loss", "grief", "support"] },
  ];
}

// ---------- Educational articles ----------

function seedArticles(): EducationalArticle[] {
  const stages = {
    preg: ["pregnancy"] as const,
    post: ["postpartum"] as const,
    baby: ["infant"] as const,
    all: ["pregnancy", "postpartum", "infant"] as ("pregnancy" | "postpartum" | "infant")[],
  };
  return [
    {
      id: "art-nutrition-pregnancy",
      title: "Eating well during pregnancy",
      description: "Practical nutrition guidance for each trimester, including foods to prioritize and limit.",
      category: "nutrition",
      content: "During pregnancy, the body needs additional nutrients — especially folate, iron, calcium, and protein. WHO guidance recommends eating a variety of foods: whole grains, legumes, vegetables, fruit, and protein sources. Iron-rich foods (meat, beans, dark leafy greens) support blood volume expansion. Limit caffeine, avoid alcohol entirely, and discuss any supplements with a healthcare provider. Small, frequent meals can help with nausea in early pregnancy. Always confirm personal dietary needs with a qualified professional.",
      sourceName: "WHO — antenatal care recommendations",
      sourceUrl: "https://www.who.int/publications/i/item/9789241549912",
      lastReviewed: "2025-01-15",
      stages: [...stages.preg],
    },
    {
      id: "art-warning-signs-pregnancy",
      title: "Pregnancy warning signs: when to seek care",
      description: "Recognized signs that warrant prompt contact with a healthcare professional.",
      category: "pregnancy",
      content: "Most pregnancies progress normally, but certain symptoms deserve prompt medical attention: severe or persistent headache, vision changes, heavy vaginal bleeding, severe abdominal pain, reduced fetal movement after quickening, fever, difficulty breathing, or signs of preterm labor (regular contractions, leaking fluid). This list is educational, not exhaustive. If you are ever unsure, contact your healthcare provider or local emergency service. MomCare does not assess symptoms — it helps you organize information to share with professionals.",
      sourceName: "WHO — antenatal care recommendations",
      sourceUrl: "https://www.who.int/publications/i/item/9789241549912",
      lastReviewed: "2025-01-15",
      stages: [...stages.preg],
    },
    {
      id: "art-postpartum-recovery",
      title: "Your body after birth: general recovery",
      description: "What is commonly experienced in the first weeks postpartum, and when to seek help.",
      category: "postpartum",
      content: "The postpartum period involves significant physical and emotional adjustment. Common experiences include bleeding (lochia) for several weeks, perineal soreness or cesarean incision healing, breast changes, hair shedding, and fatigue. Rest, nutrition, and support matter. Warning signs — heavy bleeding, fever, severe pain, or thoughts of harming yourself or your baby — warrant immediate professional contact. Recovery timelines vary; there is no single 'normal.'",
      sourceName: "WHO — postnatal care recommendations",
      sourceUrl: "https://www.who.int/publications/i/item/9789241506669",
      lastReviewed: "2025-01-15",
      stages: [...stages.post],
    },
    {
      id: "art-wellbeing-postpartum",
      title: "Emotional wellbeing after birth",
      description: "Understanding common emotional changes and where to find support.",
      category: "wellbeing",
      content: "Many parents experience a range of emotions after birth — from joy to anxiety to grief. 'Baby blues' (mild mood changes in the first two weeks) are common. Persistent low mood, loss of interest, or overwhelming anxiety may be signs of postpartum depression or anxiety and deserve professional support — they are treatable. Talking to a trusted person, resting, and seeking help early all support wellbeing. MomCare's journal is a private space for reflection, not a clinical assessment.",
      sourceName: "WHO — maternal mental health",
      sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/maternal-mental-health",
      lastReviewed: "2025-01-20",
      stages: [...stages.post],
    },
    {
      id: "art-feeding-basics",
      title: "Feeding your baby: the basics",
      description: "An overview of breastfeeding, expressed milk, and formula feeding.",
      category: "infant_care",
      content: "UNICEF and WHO recommend exclusive breastfeeding for the first six months where possible, with continued breastfeeding alongside complementary foods up to two years or beyond. Feeding may be by breast, expressed milk, or formula — all can support a baby's growth when prepared safely. Watch for hunger cues (rooting, hand-to-mouth), feed responsively, and seek lactation support if needed. Every family's feeding journey is different; there is no single right way.",
      sourceName: "UNICEF — infant and young child feeding",
      sourceUrl: "https://www.unicef.org/parenting/infant-young-child-feeding",
      lastReviewed: "2025-02-01",
      stages: [...stages.baby],
    },
    {
      id: "art-sleep-safety",
      title: "Safe sleep for your baby",
      description: "Evidence-based safe sleep practices for infants.",
      category: "infant_care",
      content: "Safe sleep reduces the risk of sudden infant death. Place your baby on their back on a firm, flat surface free of loose bedding, pillows, or soft objects. Keep the sleep area in the same room as you for the first months if possible. Avoid overheating and exposure to smoke. These are general guidelines — discuss your baby's specific situation with a healthcare provider.",
      sourceName: "WHO — postnatal care recommendations",
      sourceUrl: "https://www.who.int/publications/i/item/9789241506669",
      lastReviewed: "2025-01-15",
      stages: [...stages.baby],
    },
    {
      id: "art-vaccination-schedule",
      title: "Understanding vaccination schedules",
      description: "How childhood vaccination schedules work and why timing matters.",
      category: "vaccination",
      content: "Vaccination schedules are designed to protect infants when they are most vulnerable. The Ethiopian national immunization schedule includes vaccines at birth (BCG, polio birth dose), 6, 10, and 14 weeks, and later doses through childhood. Schedules vary by country — always follow the schedule recommended by your country's health authority and healthcare provider. MomCare shows educational schedule information and lets you record vaccinations; it does not certify that a child is up to date.",
      sourceName: "WHO — immunization coverage",
      sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/immunization-coverage",
      lastReviewed: "2025-02-01",
      stages: [...stages.baby],
    },
    {
      id: "art-milestones-overview",
      title: "Developmental milestones: what to expect",
      description: "Age-based developmental milestones and why variation is normal.",
      category: "milestones",
      content: "Developmental milestones are general markers of motor, language, social, and cognitive development. Children reach them at different rates — variation is normal. CDC milestone checklists can help you notice patterns and start conversations with healthcare providers. Milestones are educational guides, not diagnostic tools. If you have concerns about your child's development, a healthcare professional can assess properly.",
      sourceName: "CDC — developmental milestones",
      sourceUrl: "https://www.cdc.gov/ncbddd/actearly/milestones/",
      lastReviewed: "2025-02-01",
      stages: [...stages.baby],
    },
    {
      id: "art-pregnancy-loss-support",
      title: "After pregnancy loss: support and recovery",
      description: "Gentle information for mothers who have experienced miscarriage, stillbirth, or pregnancy loss.",
      category: "wellbeing",
      content: "Pregnancy loss is a significant grief that deserves compassion and support. There is no timeline for grieving, and there is no 'right' way to feel. Physical recovery varies by circumstance — some mothers need medical follow-up, others need rest and time. Bereavement support, counseling, and connecting with others who understand can help. Hospital and clinic staff can provide medical guidance. This information is educational and supportive; it is not medical advice. You are not alone.",
      sourceName: "March of Dimes — pregnancy loss support",
      sourceUrl: "https://www.marchofdimes.org/find-support/topics/pregnancy-loss",
      lastReviewed: "2025-01-20",
      stages: ["loss_support" as never].filter(Boolean) as never[],
    },
  ];
}

// ---------- Healthcare facilities (synthetic, Addis Ababa) ----------

function seedFacilities(): HealthcareFacility[] {
  return [
    { id: "fac-stpauls", name: "St. Paul's Hospital Millennium Medical College", type: "hospital", address: "Gulele Sub-City, Addis Ababa", phone: "+251 11 557 1234", description: "Tertiary teaching hospital with maternal and child health services.", lat: 9.0156, lng: 38.7636, verified: true, sourceNote: "Demo data — verify before use" },
    { id: "fac-black-lion", name: "Black Lion Specialized Hospital", type: "hospital", address: "Bole Sub-City, Addis Ababa", phone: "+251 11 551 7000", description: "Specialized referral hospital with obstetrics and gynecology.", lat: 9.0227, lng: 38.7979, verified: true, sourceNote: "Demo data — verify before use" },
    { id: "fac-zhigiti", name: "Zhigiti Health Center", type: "health_center", address: "Kirkos Sub-City, Addis Ababa", phone: "+251 11 557 8899", description: "Primary health center offering antenatal and postnatal care.", lat: 9.0100, lng: 38.7520, verified: true, sourceNote: "Demo data — verify before use" },
    { id: "fac-bole-clinic", name: "Bole Family Clinic", type: "clinic", address: "Bole Sub-City, Addis Ababa", phone: "+251 11 618 2233", description: "Private clinic with maternal health and pediatrics.", lat: 9.0300, lng: 38.7900, verified: true, sourceNote: "Demo data — verify before use" },
    { id: "fac-aramako", name: "Aramako Health Post", type: "health_center", address: "Yeka Sub-City, Addis Ababa", lat: 9.0400, lng: 38.8200, description: "Community health post providing basic maternal services.", verified: false, sourceNote: "Demo data — verify before use" },
  ];
}

// ---------- Postpartum service providers (approved only) ----------

function seedProviders(): ServiceProvider[] {
  return [
    { id: "prov-lactation", name: "Selam Lactation Support", category: "Lactation", description: "Certified lactation consultants offering home visits and feeding support.", phone: "+251 91 234 5678", address: "Bole, Addis Ababa", approved: true, sourceNote: "Demo data" },
    { id: "prov-massage", name: "Eden Postpartum Massage", category: "Massage services", description: "Gentle postpartum massage therapy for recovery and relaxation.", phone: "+251 92 345 6789", address: "Kirkos, Addis Ababa", approved: true, sourceNote: "Demo data" },
    { id: "prov-haircare", name: "Liya Hair & Wellness", category: "Hair care", description: "Postpartum hair care and wellness services.", phone: "+251 93 456 7890", address: "Gulele, Addis Ababa", approved: true, sourceNote: "Demo data" },
    { id: "prov-homehelp", name: "Hanna Home Support", category: "Postpartum support", description: "Household help and newborn care support for new mothers.", phone: "+251 94 567 8901", address: "Addis Ababa", approved: true, sourceNote: "Demo data" },
    { id: "prov-pending", name: "New Life Counseling", category: "Mental health", description: "Pending approval — not shown in directory.", approved: false, sourceNote: "Demo data" },
  ];
}

// ---------- Ethiopian vaccination schedule reference (educational) ----------

export interface VaccineRef {
  name: string;
  doses: { ageWeeks: number; label: string }[];
}

export const ETHIOPIAN_VACCINE_SCHEDULE: VaccineRef[] = [
  { name: "BCG", doses: [{ ageWeeks: 0, label: "At birth" }] },
  { name: "Polio (OPV)", doses: [{ ageWeeks: 0, label: "Birth" }, { ageWeeks: 6, label: "6 weeks" }, { ageWeeks: 10, label: "10 weeks" }, { ageWeeks: 14, label: "14 weeks" }] },
  { name: "Pentavalent (DPT-HepB-Hib)", doses: [{ ageWeeks: 6, label: "6 weeks" }, { ageWeeks: 10, label: "10 weeks" }, { ageWeeks: 14, label: "14 weeks" }] },
  { name: "PCV", doses: [{ ageWeeks: 6, label: "6 weeks" }, { ageWeeks: 10, label: "10 weeks" }, { ageWeeks: 14, label: "14 weeks" }] },
  { name: "Rotavirus", doses: [{ ageWeeks: 6, label: "6 weeks" }, { ageWeeks: 10, label: "10 weeks" }] },
  { name: "Measles", doses: [{ ageWeeks: 39, label: "9 months" }] },
];

export { todayIso, addDays };
