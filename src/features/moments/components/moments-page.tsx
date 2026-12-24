import type { ComponentType } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { IconArmchair, IconBrandWhatsapp, IconGift } from '@tabler/icons-react';
import boldLogo from '@/assets/moments/kululu-logo-bold.png';
import { Button } from '@/components/ui/button';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item';
import { KULULU_WHATSAPP_NUMBER } from '@/lib/config/contact';
import { cn } from '@/lib/utils';
import { whatsappChatUrl } from '@/lib/whatsapp';
import { KULULU_DISCOUNT } from '../utils/styles';
import { HeroGallery } from './hero-gallery';
import { RISE } from './motion';
import { OfferBar } from './offer-bar';
import { OrderForm, OrderStyleSummary } from './order-form';
import { RevealOnScroll } from './reveal-on-scroll';
import { StyleSelectionProvider } from './style-context';
import { StylePicker } from './style-picker';

const CONTAINER = 'mx-auto max-w-[1200px] px-6';

/** A general question, worded so the team can tell it from an order */
const QUESTION_URL = whatsappChatUrl(
  KULULU_WHATSAPP_NUMBER,
  'היי, יש לי שאלה על סרטוני Save the Date',
);

const STEPS = [
  {
    title: 'בוחרים סגנון וממלאים פרטים',
    text: 'ההזמנה נפתחת אצלכם בוואטסאפ, מוכנה לשליחה',
  },
  { title: 'משלמים בכרטיס אשראי', text: 'אחרי שנאשר איתכם את הפרטים' },
  { title: 'מקבלים את הסרטון', text: 'באותו יום, ישר לוואטסאפ' },
];

const KULULU_FEATURES: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  text: string;
}[] = [
  {
    icon: IconBrandWhatsapp,
    title: 'אישורי הגעה בוואטסאפ',
    text: 'תשובות בלחיצה אחת',
  },
  {
    icon: IconGift,
    title: 'מתנות דיגיטליות',
    text: 'בביט ובפייבוקס, בחינם וללא עמלות',
  },
  {
    icon: IconArmchair,
    title: 'סידורי הושבה',
    text: 'גוררים מוזמנים לשולחנות',
  },
];

const FAQ = [
  {
    question: 'תוך כמה זמן הסרטון מוכן?',
    answer: 'עוד באותו היום, אחרי קבלת התשלום',
  },
  {
    question: 'אפשר להחליף את מוזיקת הרקע?',
    answer:
      'לא, אבל תקבלו גם גרסה בלי מוזיקה, ותוכלו להוסיף לה שיר שאתם אוהבים כשתעלו אותה לרשתות החברתיות',
  },
  {
    question: 'באיזה פורמט מקבלים את הסרטון?',
    answer: 'קובץ MP4 אנכי, מותאם לוואטסאפ ולרשתות החברתיות',
  },
  {
    question: 'איך משלמים?',
    answer: 'בכרטיס אשראי. אחרי שנאשר את הפרטים, נשלח לכם בוואטסאפ קישור לתשלום מאובטח',
  },
];

/** The Kululu Moments mark, in the footer and, smaller, in the header */
function MomentsBrand({ inHeader }: { inHeader?: boolean }) {
  return (
    <span
      dir="ltr"
      className={cn(
        'border-foreground/12 bg-card flex shrink-0 items-start gap-1.5 rounded-full border py-[7px] pr-4 pl-3',
        inHeader && 'max-[479px]:gap-1 max-[479px]:pr-3 max-[479px]:pl-2.5',
      )}
    >
      <Image
        src={boldLogo}
        alt="Kululu"
        priority={inHeader}
        className={cn('h-7 w-auto', inHeader && 'h-6 max-[479px]:h-5')}
      />
      <span
        className={cn(
          'font-rubik text-black',
          // leading-none comes last: cn() drops it when a font size follows
          inHeader
            ? 'mt-[3px] text-[18.5px] leading-none max-[479px]:text-[15.5px]'
            : 'mt-1 text-[21.5px] leading-none',
        )}
      >
        Moments
      </span>
    </span>
  );
}

function Header() {
  return (
    <header
      className={cn(
        CONTAINER,
        'flex items-center justify-between gap-3 py-5 max-[479px]:gap-2 max-[479px]:px-4',
      )}
    >
      <Button
        asChild
        variant="outline"
        className="border-foreground/12 bg-card h-11 gap-2 rounded-full px-5 text-[15px] font-medium max-[479px]:h-10 max-[479px]:gap-1.5 max-[479px]:px-3 max-[479px]:text-sm max-[349px]:w-10 max-[349px]:px-0"
      >
        <a href={QUESTION_URL} target="_blank" rel="noopener">
          <IconBrandWhatsapp
            aria-hidden
            className="size-[22px] max-[479px]:size-[18px]"
            stroke={1.8}
          />
          {/* Only the icon fits beside the logo on the narrowest phones */}
          <span className="max-[349px]:sr-only">דברו איתנו</span>
        </a>
      </Button>
      <MomentsBrand inHeader />
    </header>
  );
}

function Hero() {
  return (
    <section className={`${CONTAINER} pt-20 pb-24 text-center`}>
      <h1
        className={`${RISE} mx-auto mb-5 max-w-[820px] text-[44px] leading-[1.05] font-extralight tracking-[-0.02em] min-[761px]:text-[76px]`}
      >
        ה־Save the Date שלכם{' '}
        <span className="text-primary-strong font-medium">בסרטון</span>
      </h1>
      <p
        className={`${RISE} text-muted-foreground mx-auto mb-8 max-w-[560px] text-xl leading-[1.6]`}
        style={{ animationDelay: '80ms' }}
      >
        סרטון מעוצב וטרנדי מותאם אישית עם השמות והתאריך שלכם
      </p>
      <div
        className={`${RISE} mb-16 flex flex-wrap justify-center gap-3`}
        style={{ animationDelay: '160ms' }}
      >
        <Button
          asChild
          className="h-auto rounded-full px-8 py-[17px] text-[17px]"
        >
          <a href="#order">ליצירת סרטון משלכם</a>
        </Button>
        <Button
          asChild
          variant="outline"
          className="border-foreground/18 bg-card h-auto rounded-full px-[30px] py-4 text-[17px] font-normal"
        >
          <a href="#styles">לצפייה בסגנונות</a>
        </Button>
      </div>
      <HeroGallery />
    </section>
  );
}

function Steps() {
  return (
    <section className={`${CONTAINER} py-24`}>
      <RevealOnScroll>
        <h2 className="mb-12 text-[44px] leading-tight font-light">
          הדרך שלכם לסרטון מרגש
        </h2>
      </RevealOnScroll>
      <ol className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-4">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <RevealOnScroll delay={index * 100} className="h-full">
              <Item className="bg-card h-full flex-nowrap rounded-[24px] p-6">
                <ItemMedia
                  aria-hidden="true"
                  className="bg-primary-tint text-primary-strong size-12 rounded-full text-xl font-bold"
                >
                  {index + 1}
                </ItemMedia>
                <ItemContent>
                  <ItemTitle className="text-[19px]">
                    <h3>{step.title}</h3>
                  </ItemTitle>
                  <ItemDescription className="line-clamp-none text-base">
                    {step.text}
                  </ItemDescription>
                </ItemContent>
              </Item>
            </RevealOnScroll>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Order() {
  return (
    <section id="order" className={`${CONTAINER} pb-24`}>
      <RevealOnScroll className="bg-card flex flex-wrap gap-12 rounded-[32px] p-[clamp(24px,5vw,64px)]">
        <div className="flex-[1_1_325px]">
          <h2 className="mb-4 text-5xl leading-[1.1] font-light">בואו נתחיל</h2>
          <p className="text-muted-foreground mb-6 text-lg leading-[1.6]">
            ממלאים כאן את הפרטים, ההודעה נפתחת בוואטסאפ של Kululu, ואנחנו חוזרים
            אליכם עם קישור לתשלום מאובטח
          </p>
          <OrderStyleSummary />
          <p className="mt-6 flex items-center gap-2.5 text-[17px]">
            <IconGift
              aria-hidden
              className="text-primary-strong size-[22px] shrink-0"
              stroke={1.5}
            />
            <span>
              כולל {KULULU_DISCOUNT} הנחה על ניהול האירוע ב־Kululu
            </span>
          </p>
        </div>
        <OrderForm />
      </RevealOnScroll>
    </section>
  );
}

function KululuSection() {
  return (
    <section className="bg-primary-tint font-rubik">
      <RevealOnScroll className={`${CONTAINER} py-[88px] text-center`}>
        <Image
          src="/logo-navbar.png"
          alt="Kululu"
          width={682}
          height={173}
          className="mx-auto mb-5 h-10 w-auto"
        />
        <h2 className="mx-auto mb-3.5 max-w-[700px] text-[40px] leading-[1.1] font-extrabold">
          אחרי ה־Save the Date מגיע התכנון
        </h2>
        <p className="text-foreground/75 mx-auto mb-9 max-w-[560px] text-[17px] leading-[1.6]">
          Kululu מנהלת לכם את כל החתונה מהטלפון, מתחילים בחינם
        </p>
        <ItemGroup className="mx-auto mb-9 grid max-w-[1080px] grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4 text-start">
          {KULULU_FEATURES.map(({ icon: Icon, title, text }) => (
            <Item
              key={title}
              role="listitem"
              className="bg-card flex-nowrap rounded-[18px] border-0 px-5 py-[18px]"
            >
              <ItemMedia
                variant="icon"
                className="bg-primary-tint text-primary-strong size-11 rounded-xl border-0 group-has-[[data-slot=item-description]]/item:translate-y-0 group-has-[[data-slot=item-description]]/item:self-center"
              >
                <Icon className="size-6" aria-hidden="true" />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="text-[17px] leading-[1.35] font-bold">
                  {title}
                </ItemTitle>
                <ItemDescription className="text-foreground/75 text-[15px] leading-[1.45]">
                  {text}
                </ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
        <Button
          asChild
          className="h-auto rounded-2xl px-8 py-[18px] text-[17px] font-bold"
        >
          <Link href="/login">התחילו לתכנן בחינם</Link>
        </Button>
      </RevealOnScroll>
    </section>
  );
}

function Faq() {
  return (
    <section className={`${CONTAINER} py-24`}>
      <RevealOnScroll className="flex flex-wrap gap-12">
        <h2 className="flex-[1_1_260px] text-[44px] leading-tight font-light">
          שאלות נפוצות
        </h2>
        <dl className="grid flex-[2_1_520px] grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-x-10 gap-y-7">
          {FAQ.map(({ question, answer }) => (
            <div key={question}>
              <dt className="mb-1.5 text-lg font-medium">{question}</dt>
              <dd className="text-muted-foreground leading-[1.6]">{answer}</dd>
            </div>
          ))}
        </dl>
      </RevealOnScroll>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-foreground/10 border-t">
      <div
        className={`${CONTAINER} flex flex-wrap items-center justify-between gap-4 py-8 text-[15px]`}
      >
        <MomentsBrand />
        <nav
          aria-label="קישורים"
          className="text-primary-strong [&_a:hover]:text-foreground flex flex-wrap gap-5 underline"
        >
          <Link href="/">kulu-lu.com</Link>
          <Link href="/privacy">מדיניות פרטיות</Link>
          <Link href="/terms">תנאי שימוש</Link>
        </nav>
      </div>
    </footer>
  );
}

/** The Kululu Moments page, where couples order a Save the Date Video */
export function MomentsPage() {
  return (
    // theme-locked-light: a marketing page, always light - see the comment
    // above `.theme-locked-light` in globals.css. data-ui-scale: the design's
    // sizes are exact, so the app's own scale is off.
    <div
      dir="rtl"
      data-ui-scale="1"
      className="theme-locked-light bg-app-shell font-heebo text-foreground min-h-screen"
    >
      <OfferBar />
      <Header />
      <main>
        <StyleSelectionProvider>
          <Hero />
          <section id="styles" className="bg-card">
            <RevealOnScroll className={`${CONTAINER} py-24`}>
              <h2 className="mb-3 text-5xl leading-tight font-light tracking-[-0.01em]">
                בחרו סגנון
              </h2>
              <p className="text-muted-foreground mb-8 text-lg">
                כל סגנון מותאם אישית לשמות ולתאריך שלכם
              </p>
              <StylePicker />
            </RevealOnScroll>
          </section>
          <Steps />
          <Order />
        </StyleSelectionProvider>
        <KululuSection />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
