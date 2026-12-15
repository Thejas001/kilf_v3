'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError } from '@/lib/bookings';
import { fieldErrors, genzPrice, getGenzOptions, registerGenz, rupees, type GenzOptions, type GenzResult } from '@/lib/genz';
import { icons, illustrations, type IconName } from './assets';

/**
 * KILF × Gen Z page, ported from the KILF-GenZ-Page-v3.html design.
 * Styles live in src/styles/genz.css (scoped under .gzp, classes prefixed gz-).
 * The site header, footer and mobile menu stay as they are; the design's own
 * header became the sticky in-page section nav below the site header.
 */

const LOGO_WHITE = '/kilf-assets/genz/kilf-genz-logo-white.svg';
const LOGO_COLOR = '/kilf-assets/genz/kilf-genz-logo-color.svg';
const THEME_KEY = 'kilf-genz-theme';

function Ic({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icons[name] }}
    />
  );
}

/** Static decorative SVG from the design (inline so it can use the theme variables). */
function Ill({ name }: { name: keyof typeof illustrations }) {
  return <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: illustrations[name] }} />;
}

/** Sections hidden for now. Set to true to bring them (and their section-nav links) back. */
const SHOW_COMPETE = false;
const SHOW_LEARN = false;

const subnav: [string, string][] = (
  [
    ['top', 'Overview'],
    ['programme', 'What’s on'],
    ['register', 'Register'],
    ['compete', 'Compete'],
    ['learn', 'Learn & culture'],
    ['vol', 'Volunteer'],
    ['dates', 'Dates'],
    ['faq', 'FAQ'],
  ] as [string, string][]
).filter(([id]) => (id !== 'compete' || SHOW_COMPETE) && (id !== 'learn' || SHOW_LEARN));

const marquee = ['DEBATE', 'POETRY', 'DISCUSSIONS', 'WRITING', 'READING', 'COSPLAY', 'OPEN MIC', 'GAMES', 'CREATORS', 'CULTURE ZONES'];

const formats: [IconName, string, string][] = [
  ['mic', 'Debate', 'Inter-College Debate Championship, prelims to a live final'],
  ['feather', 'Poetry', 'Slam poetry and open mic, in Malayalam or English'],
  ['chats', 'Discussions', 'Panels on the questions Gen Z actually asks'],
  ['pen', 'Writing', 'Flash fiction and creative writing workshops'],
  ['book', 'Reading', 'Silent reading party, book talks, read-aloud sessions'],
  ['mask', 'Cosplay', 'Come as a character from Malayalam literature'],
  ['audio', 'Storytelling & open mic', 'Stories, spoken word and stand-up literature'],
  ['puzzle', 'Games', 'Book treasure hunt and word games'],
  ['clapper', 'Creators & media', 'AI and reel-making workshops, creator sessions'],
  ['sparkles', 'Culture zones', 'Fashion · Music · Books · Food · Korean culture'],
];

const teams: [IconName, string][] = [
  ['door', 'Welcome & Entry'],
  ['mic', 'Stage & Green Room'],
  ['handshake', 'Guest Care'],
  ['puzzle', 'Games Zone'],
  ['book', 'Book Fair & Signings'],
  ['camera', 'Media Desk'],
  ['leaf', 'Green Team'],
  ['heartHandshake', 'Saha Jeevanam Buddies'],
];

const colleges = [
  'Sree Narayana College, Kollam',
  'Fatima Mata National College, Kollam',
  'Sree Narayana College for Women, Kollam',
  'TKM College of Arts & Science, Kollam',
  'MMNSS College, Kottiyam',
  'Baby John Memorial Govt College, Chavara',
  'Amrita School of Arts & Sciences, Amritapuri',
  'Sree Vidyadhiraja College, Karunagappally',
  'Govt Arts & Science College, Karunagappally',
  'TKM College of Engineering, Karikode',
  'Amrita School of Engineering, Amritapuri',
  'UKF College of Engineering, Parippally',
  'College of Engineering, Karunagappally',
  'Bishop Jerome Institute, Kollam',
  'Other college in Kollam district',
];

/** [code the backend stores, label]. Same codes as the backend's GENZ_CATEGORY_GROUPS. */
const categories: [string, [string, string][]][] = [
  ['Compete', [['DEBATE', 'Debate (team of 2)'], ['POETRY_SLAM', 'Poetry Slam'], ['RAP_CYPHER', 'Rap Cypher'], ['BATTLE_OF_THE_BANDS', 'Battle of the Bands'], ['COSPLAY', 'Cosplay'], ['REEL_CHALLENGE', 'Reel Challenge'], ['MOBILE_PHOTOGRAPHY', 'Mobile Photography']]],
  ['Talent Hunt', [['TALENT_WRITING', 'Writing'], ['TALENT_THINKERS_SPEAKERS', 'Thinkers & speakers'], ['TALENT_PERFORMANCE', 'Performance'], ['TALENT_VISUAL_ARTS', 'Visual arts'], ['TALENT_REEL_90', 'Reel (90 sec)']]],
  ['Academic', [['PAPER_PRESENTATION', 'Paper presentation'], ['YOUNG_SCHOLARS_COLLOQUIUM', 'Young Scholars’ Colloquium'], ['ESSAY', 'Essay'], ['TRANSLATION', 'Translation'], ['BOOK_REVIEW', 'Book review']]],
  ['Learn', [['AI_WORKSHOPS', 'AI workshops'], ['SPOKEN_WORD', 'Spoken word'], ['REELS_PODCASTING', 'Reels & podcasting'], ['ZINE_MAKING', 'Zine making'], ['ILLUSTRATION_LIVE_ART', 'Illustration & live art'], ['PHOTO_WALK', 'Photo walk'], ['CREATOR_SESSIONS', 'Creator sessions']]],
  ['Be on the team', [['VOLUNTEER', 'Volunteer'], ['CAMPUS_AMBASSADOR', 'Campus ambassador'], ['CREATOR_CREW', 'Creator Crew']]],
  ['Just visiting', [['ATTEND_FESTIVAL', 'Attend the festival']]],
];

type Comp = { icon: IconName; title: string; text: string; when: string; prize?: string };
const competitions: { id: string; label: string; items: Comp[] }[] = [
  {
    id: 'inter',
    label: 'Inter-college',
    items: [
      { icon: 'mic', title: 'Campus Debate Championship', text: 'Teams of 2 per college. Prelims in colleges; final topic: Stay or Fly?', when: 'Prelims to 19 Dec · Final 4 Jan', prize: 'Trophy + passes' },
      { icon: 'feather', title: 'Poetry Slam: The Unfiltered Stage', text: 'College entries through the open call; audience vote in the final', when: 'Round 1, 1 Jan · Final 2 Jan', prize: 'Feature on @kilf.life' },
      { icon: 'music', title: 'Battle of the Bands', text: 'College bands, 20 minutes each, judged on stage', when: '2 Jan, 3–4 PM', prize: 'Trophy' },
      { icon: 'audio', title: 'Rap Cypher: Kollam Bars', text: 'College rappers on a set beat; Kollam and Ashtamudi themes', when: '2 Jan, 2–3 PM' },
      { icon: 'clapper', title: 'Inter-College Reel Challenge', text: 'Why should your college be part of KILF 2027?', when: '11–24 Dec, online', prize: 'Group passes' },
      { icon: 'mask', title: 'Character Come Alive: Cosplay', text: 'College teams as characters from books; 1-minute intro', when: '3 Jan' },
      { icon: 'camera', title: 'Gen Z Mobile Photography Challenge', text: 'One photograph of Kollam on a mobile phone. #KILFThroughYourLens', when: 'Entries 10–25 Dec · Winners 3 Jan', prize: 'Prizes + exhibition' },
    ],
  },
  {
    id: 'acad',
    label: 'Academic',
    items: [
      { icon: 'presentation', title: 'Student Paper Presentations', text: 'UG and PG papers on literature, media, translation, climate and culture', when: 'Abstracts by 18 Dec · Present 2–3 Jan', prize: 'Certificate + e-book' },
      { icon: 'cap', title: 'Young Scholars’ Colloquium', text: 'PG and PhD students, 10-minute talks with a faculty respondent', when: '3 Jan', prize: 'Certificate' },
      { icon: 'pen', title: 'Essay Competition', text: 'What should Kollam read in 2030? Malayalam or English, 1,000 words', when: 'Entries by 20 Dec · Results 3 Jan', prize: 'Books + feature on kilf.in' },
      { icon: 'languages', title: 'Translation Challenge', text: 'A short poem, Malayalam ↔ English, on the spot', when: '2 Jan' },
      { icon: 'bookmark', title: 'Book Review Writing', text: '500 words on any book you read in 2026; best published on kilf.in', when: 'Entries by 22 Dec' },
      { icon: 'scroll', title: 'KILF Gen Z Review', text: 'The best papers and essays, published as an e-book', when: 'After the festival' },
    ],
  },
  {
    id: 'hunt',
    label: 'Talent Hunt',
    items: [
      {
        icon: 'trophy',
        title: 'KILF 2027 Talent Hunt',
        text: 'Writing · Thinkers & speakers · Performance · Visual arts · Reel challenge (9:16, up to 90 sec). Email kilflife2027@gmail.com',
        when: 'Last date 20 Dec · Results by 26 Dec',
        prize: 'Perform at KILF + certificate',
      },
    ],
  },
];

const workshops: [IconName, string][] = [
  ['bot', 'AI for Creators: Prompt to Post'],
  ['pen', 'Writing with AI, Honestly'],
  ['briefcase', 'AI for Your Career'],
  ['feather', 'Spoken Word Workshop'],
  ['podcast', 'Reels & Podcasting Lab'],
  ['scissors', 'Zine Making'],
  ['star', 'Main Character Energy'],
  ['shield', 'Influence with Integrity'],
  ['book', 'From Reels to Books'],
];

const zones: [IconName, string][] = [
  ['shirt', 'Fashion'],
  ['music', 'Music'],
  ['book', 'Books'],
  ['utensils', 'Food'],
  ['heart', 'Korean culture'],
];

const dates: [string, string][] = [
  ['10 Dec', 'Open calls open'],
  ['20 Dec', 'Free registration ends'],
  ['22 Dec', 'Line-up revealed'],
  ['25 Dec', 'Photo entries close'],
  ['31 Dec', 'KILF 2027 opens'],
  ['4 Jan', 'Finals & Champion College'],
];

const faqs: [string, ReactNode][] = [
  ['Who can join?', 'College students (UG and PG) in Kollam district. Most events are free with registration.'],
  ['Is registration free?', 'Yes, until 20 December.'],
  ['Do I get a certificate?', 'Yes: participants, volunteers and ambassadors all receive certificates.'],
  ['Can my college host a campus session?', <>Yes. Write to <a href="mailto:kilflife2027@gmail.com">kilflife2027@gmail.com</a>.</>],
];

/** Split the headline into words so each one can animate in (as in the design). */
function Words({ text, start }: { text: string; start: number }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <span key={i}>
          {i > 0 && ' '}
          <span className="gz-w" style={{ animationDelay: `${0.12 + (start + i) * 0.09}s` }}>
            {w}
          </span>
        </span>
      ))}
    </>
  );
}

interface Props {
  /** Pre-rendered QR code SVG pointing at the @kilf.life Instagram. */
  qrSvg: string;
  instagramUrl: string;
}

export function GenZPage({ qrSvg, instagramUrl }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [flipped, setFlipped] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState('inter');
  const [cats, setCats] = useState<Set<string>>(new Set());
  const [college, setCollege] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [catError, setCatError] = useState(false);
  const started = useRef(Date.now());
  // Registration types (free or paid) come from the backend; undefined = loading, null = unreachable.
  const [options, setOptions] = useState<GenzOptions | null | undefined>(undefined);
  const [passId, setPassId] = useState('');
  const [result, setResult] = useState<GenzResult | null>(null);
  const [errMsg, setErrMsg] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});

  useEffect(() => {
    getGenzOptions().then((o) => {
      setOptions(o);
      if (o?.passes.length) setPassId(o.passes[0].id);
    });
  }, []);
  const passes = options?.passes ?? [];
  const pass = passes.find((p) => p.id === passId);
  const price = pass ? genzPrice(pass) : null;

  // Remember the visitor's theme choice.
  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') setTheme(saved);
  }, []);
  const toggleTheme = () =>
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      return next;
    });

  // Motion from the design: progress bar, cursor glow, count-ups, scroll reveal, scroll spy.
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups: (() => void)[] = [];

    const bar = el.querySelector<HTMLElement>('.gz-prog-bar');
    const onScroll = () => {
      const h = document.documentElement;
      if (bar) bar.style.transform = `scaleX(${h.scrollTop / (h.scrollHeight - h.clientHeight || 1)})`;
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    cleanups.push(() => removeEventListener('scroll', onScroll));

    const hero = el.querySelector<HTMLElement>('.gz-hero');
    if (hero) {
      const move = (e: MouseEvent) => {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
        hero.style.setProperty('--my', `${e.clientY - r.top}px`);
      };
      hero.addEventListener('mousemove', move);
      cleanups.push(() => hero.removeEventListener('mousemove', move));
    }

    const countUp = (b: HTMLElement) => {
      const target = parseInt(b.dataset.n || b.textContent || '', 10);
      if (Number.isNaN(target) || reduce) return;
      b.dataset.n = String(target);
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / 1400);
        b.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      b.textContent = '0';
      requestAnimationFrame(step);
    };
    const statTimer = setTimeout(() => el.querySelectorAll<HTMLElement>('.gz-stats3 b').forEach(countUp), 1200);
    cleanups.push(() => clearTimeout(statTimer));

    const sel = '.gz-head, .gz-sec h2, .gz-lab, .gz-wc, .gz-cc, .gz-zt, .gz-lc2, .gz-box, .gz-vband, .gz-form, .gz-reg > div:first-child, .gz-faq details, .gz-follow, .gz-close h2, .gz-contact, .gz-vst > div';
    const els = [...el.querySelectorAll<HTMLElement>(sel)].filter((e) => !e.closest('.gz-hero'));
    if (!reduce) {
      els.forEach((e) => {
        e.classList.add('gz-rv');
        const sib = [...(e.parentElement?.children ?? [])].filter((x) => x.matches(sel));
        e.style.transitionDelay = `${Math.min(sib.indexOf(e), 10) * 0.06}s`;
      });
    }
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('gz-in');
            io.unobserve(en.target);
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );
    els.forEach((e) => io.observe(e));
    el.querySelectorAll('.gz-tl').forEach((e) => io.observe(e));
    cleanups.push(() => io.disconnect());

    const vo = new IntersectionObserver(
      (es) =>
        es.forEach((en) => {
          if (en.isIntersecting) {
            en.target.querySelectorAll<HTMLElement>('.gz-vst b').forEach(countUp);
            vo.unobserve(en.target);
          }
        }),
      { threshold: 0.4 },
    );
    el.querySelectorAll('.gz-vband').forEach((e) => vo.observe(e));
    cleanups.push(() => vo.disconnect());

    const links = [...el.querySelectorAll<HTMLAnchorElement>('.gz-sub a')];
    const secs = links.map((a) => el.querySelector(a.getAttribute('href') || '')).filter(Boolean) as Element[];
    const spy = new IntersectionObserver(
      (es) =>
        es.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((a) => {
            const on = a.getAttribute('href') === `#${en.target.id}`;
            a.classList.toggle('gz-act', on);
            // On narrow screens the links scroll sideways: keep the active one in view.
            const row = a.parentElement;
            if (on && row && row.scrollWidth > row.clientWidth) {
              row.scrollTo({ left: a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
            }
          });
        }),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    secs.forEach((s) => spy.observe(s));
    cleanups.push(() => spy.disconnect());

    return () => cleanups.forEach((f) => f());
  }, []);

  const toggleCat = (c: string, on?: boolean) =>
    setCats((prev) => {
      const next = new Set(prev);
      if (on ?? !next.has(c)) next.add(c);
      else next.delete(c);
      return next;
    });

  const otherCollege = college.startsWith('Other');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cats.size) {
      setCatError(true);
      return;
    }
    const fd = new FormData(e.currentTarget);
    // Bots: filled honeypot or inhumanly fast → pretend success, send nothing.
    if (fd.get('_gotcha') || Date.now() - started.current < 2500) {
      setStatus('done');
      return;
    }
    if (!pass) {
      setErrMsg(
        options === null
          ? 'Could not reach the registration server. Check your connection and try again.'
          : passes.length
            ? 'Choose a registration type above.'
            : 'Registration hasn’t opened yet. Please check back soon.',
      );
      setStatus('error');
      return;
    }
    const form = {
      ticketId: pass.id,
      fullName: String(fd.get('name') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      email: String(fd.get('email') || '').trim(),
      course: String(fd.get('course') || '').trim(),
      college: (otherCollege ? String(fd.get('college_other') || '') : college).trim(),
      categories: [...cats],
    };
    setStatus('sending');
    setErrMsg('');
    setErrs({});
    try {
      setResult(await registerGenz(form, pass.name));
      setStatus('done');
      // The form collapses to a short message; keep it in view.
      requestAnimationFrame(() => document.getElementById('register')?.scrollIntoView({ block: 'start' }));
    } catch (err) {
      setErrs(fieldErrors(err));
      setErrMsg(
        err instanceof ApiError && err.errors.length
          ? 'Please check the highlighted fields.'
          : err instanceof Error
            ? err.message
            : 'Something went wrong. Please try again, or email kilflife2027@gmail.com.',
      );
      setStatus('error');
    }
  }

  const active = competitions.find((c) => c.id === filter) ?? competitions[0];

  return (
    <div ref={root} className="gzp" data-theme={theme}>
      <div className="gz-prog-bar" aria-hidden="true" />

      <nav className="gz-sub" aria-label="On this page">
        <div className="gz-inner">
          <div className="gz-links">
            {subnav.map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </div>
          <button type="button" className="gz-mode" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            <Ic name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
          </button>
        </div>
      </nav>

      <section className="gz-hero" id="top" aria-labelledby="gz-h1">
        <div className="gz-wrap gz-hw">
          <Ill name="hill" />
          <p className="gz-eyebrow">
            <span className="gz-dot" />
            KILF × GEN Z · 31 DEC 2026 – 4 JAN 2027 · KOLLAM
          </p>
          <h1 id="gz-h1" className="gz-h1v">
            <Words text="Your voice doesn’t" start={0} />
            <br />
            <em>
              <Words text="need permission." start={3} />
            </em>
          </h1>
          <p className="gz-mission">Discovering the future speakers, thinkers, poets and writers.</p>
          <div className="gz-cta">
            <a className="gz-btn" href="#register">
              Register free ↗
            </a>
            <a className="gz-ghost" href="#programme">
              See what’s on
            </a>
            <a className="gz-ghost gz-tovol" href="#register" onClick={() => toggleCat('VOLUNTEER', true)}>
              <Ic name="handshake" size={16} /> Volunteer with us
            </a>
          </div>
          <p className="gz-eb">
            <b>EARLY BIRD</b> Free registration until 20 December
          </p>
          <div className="gz-stats3" style={{ marginTop: 44 }}>
            <div>
              <b>10</b>
              <span>Formats</span>
            </div>
            <div>
              <b>5</b>
              <span>Festival days</span>
            </div>
            <div>
              <b>14</b>
              <span>Competitions</span>
            </div>
            <div>
              <b>200</b>
              <span>Volunteers</span>
            </div>
          </div>
        </div>
      </section>

      <div className="gz-marq" aria-hidden="true">
        <div>
          {[...marquee, ...marquee].map((m, i) => (
            <span key={i} style={{ display: 'contents' }}>
              <span>{m}</span>
              <i>✳</i>
            </span>
          ))}
        </div>
      </div>

      <section className="gz-prog" id="programme" aria-labelledby="gz-prog-h">
        <div className="gz-wrap">
          <div className="gz-head" style={{ marginBottom: 0 }}>
            <div>
              <p className="gz-lab">What’s on</p>
              <h2 id="gz-prog-h">
                A stage run <em>by and for</em>
                <br />
                young Kerala.
              </h2>
            </div>
            <p className="gz-tag">Full Gen Z Stage schedule on 22 December</p>
          </div>
          <div className="gz-won">
            {formats.map(([icon, title, desc], i) => {
              const on = flipped.has(i);
              return (
                <button
                  key={title}
                  type="button"
                  className={`gz-wc${on ? ' gz-flip' : ''}`}
                  aria-pressed={on}
                  aria-label={`${title}: ${on ? desc : 'show details'}`}
                  onClick={() =>
                    setFlipped((prev) => {
                      const next = new Set(prev);
                      if (next.has(i)) next.delete(i);
                      else next.add(i);
                      return next;
                    })
                  }
                >
                  <span className="gz-wcin">
                    <span className="gz-fr">
                      <span className="gz-wi">
                        <Ic name={icon} size={26} />
                      </span>
                      <b>{title}</b>
                      <span className="gz-hint">
                        Tap to reveal <Ic name="rotate" size={13} />
                      </span>
                    </span>
                    <span className="gz-bk">
                      <span className="gz-wi gz-sm">
                        <Ic name={icon} size={20} />
                      </span>
                      <b>{title}</b>
                      <span className="gz-d">{desc}</span>
                      <span className="gz-hint">Tap to flip back</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="gz-volsec" id="vol" aria-labelledby="gz-vol-h">
        <div className="gz-wrap">
          <div className="gz-vband">
            <div className="gz-vtxt">
              <p className="gz-vlab">
                <span className="gz-live" />
                VOLUNTEER REGISTRATION OPEN
              </p>
              <h2 id="gz-vol-h">
                Run the festival
                <br />
                with us.
              </h2>
              <p>Be part of the crew behind KILF 2027. Pick a team, get trained before the festival, and earn a certificate.</p>
              <div className="gz-vst">
                <div>
                  <b>200</b>
                  <span>seats</span>
                </div>
                <div>
                  <b>8</b>
                  <span>teams</span>
                </div>
                <div>
                  <b>5</b>
                  <span>festival days</span>
                </div>
              </div>
              <div className="gz-vchips">
                {teams.map(([icon, label]) => (
                  <span key={label} className="gz-lc2">
                    <Ic name={icon} size={16} /> {label}
                  </span>
                ))}
              </div>
            </div>
            <div className="gz-vside">
              <Ill name="vill" />
              <a className="gz-btn gz-big gz-tovol" href="#register" onClick={() => toggleCat('VOLUNTEER', true)}>
                Register as a volunteer ↗
              </a>
              <small>Free · certificate for every volunteer</small>
            </div>
          </div>
        </div>
      </section>

      <section className="gz-sec gz-alt" id="register" aria-labelledby="gz-reg-h">
        <div className="gz-wrap gz-reg">
          <div>
            <p className="gz-lab">Register · free till 20 Dec</p>
            <h2 id="gz-reg-h">
              Pick what you’re <em>in for.</em>
            </h2>
            <p className="gz-lead">One free registration covers everything. Choose as many categories as you like, and we’ll send you the details for each one.</p>
            <Ill name="rill" />
            <ul className="gz-steps">
              <li>
                <i>01</i>Register free before 20 December
              </li>
              <li>
                <i>02</i>Pick your categories
              </li>
              <li>
                <i>03</i>Get details and deadlines on WhatsApp and email
              </li>
            </ul>
          </div>
          <form className="gz-form" onSubmit={submit}>
            {status === 'done' && result?.status === 'CONFIRMED' ? (
              <div className="gz-done" role="status">
                <Ic name="check" size={44} />
                <b>You’re in.</b>
                <span>
                  Registration <strong lang="en">{result.bookingNumber}</strong>. Your pass is on its way to your email; check WhatsApp and email for your category details.
                </span>
              </div>
            ) : status === 'done' && result ? (
              <div className="gz-done gz-unpaid" role="status">
                <b>Payment not completed</b>
                <span>
                  Your registration <strong lang="en">{result.bookingNumber}</strong> is waiting for payment. If money was taken it will confirm automatically and your pass will be emailed; otherwise register again.
                </span>
                <button type="button" className="gz-ghost" onClick={() => { setResult(null); setStatus('idle'); }}>
                  Try again
                </button>
              </div>
            ) : (
              <div>
                <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px' }} />
                <div className="gz-passes" role="radiogroup" aria-label="Registration type">
                  {options === undefined && <p className="gz-pmsg">Loading registration types…</p>}
                  {options !== undefined && !passes.length && (
                    <p className="gz-pmsg">{options === null ? 'Could not load registration types. Refresh the page to try again.' : 'Registration opens soon.'}</p>
                  )}
                  {passes.map((p) => {
                    const pr = genzPrice(p);
                    return (
                      <label key={p.id} className={`gz-pass${p.id === passId ? ' gz-on' : ''}`}>
                        <input type="radio" name="pass" value={p.id} checked={p.id === passId} onChange={() => setPassId(p.id)} />
                        <span className="gz-pn">{p.name}</span>
                        <span className="gz-pp">
                          {pr.original != null && <s>{rupees(pr.original)}</s>}
                          <b>{pr.isFree ? 'Free' : rupees(pr.now)}</b>
                          {pr.percentOff != null && <em>{pr.percentOff}% off</em>}
                        </span>
                        {p.description && <span className="gz-pd">{p.description}</span>}
                        {p.availableQuantity != null && p.availableQuantity <= 50 && <span className="gz-pd">{p.availableQuantity} left</span>}
                      </label>
                    );
                  })}
                </div>
                <div className="gz-fg">
                  <label className="gz-fl">
                    Full name
                    <input required name="name" autoComplete="name" placeholder="Your name" minLength={2} aria-invalid={!!errs.fullName} />
                    {errs.fullName && <small className="gz-ferr">{errs.fullName}</small>}
                  </label>
                  <label className="gz-fl">
                    Phone (WhatsApp)
                    <input required name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="+91" aria-invalid={!!errs.phone} />
                    {errs.phone && <small className="gz-ferr">{errs.phone}</small>}
                  </label>
                  <label className="gz-fl">
                    Email
                    <input required name="email" type="email" autoComplete="email" placeholder="you@email.com" aria-invalid={!!errs.email} />
                    {errs.email && <small className="gz-ferr">{errs.email}</small>}
                  </label>
                  <label className="gz-fl">
                    Course & year
                    <input required name="course" minLength={2} placeholder="e.g. BA English, 2nd year" aria-invalid={!!errs.course} />
                    {errs.course && <small className="gz-ferr">{errs.course}</small>}
                  </label>
                  <label className="gz-fl gz-full">
                    College
                    <select required name="college" value={college} onChange={(e) => setCollege(e.target.value)}>
                      <option value="">Select your college</option>
                      {colleges.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  {otherCollege && (
                    <label className="gz-fl gz-full gz-othc gz-show">
                      College name
                      <input name="college_other" required autoFocus placeholder="Type your college name" />
                    </label>
                  )}
                </div>
                <div className="gz-cat" role="group" aria-labelledby="gz-cat-l">
                  <p id="gz-cat-l">Choose your categories</p>
                  {categories.map(([group, items]) => (
                    <div key={group} className="gz-cgp">
                      <small>{group}</small>
                      <div className="gz-chips">
                        {items.map(([code, label]) => (
                          <label key={code} className="gz-chip">
                            <input
                              type="checkbox"
                              name="cat"
                              value={code}
                              checked={cats.has(code)}
                              onChange={(e) => {
                                toggleCat(code, e.target.checked);
                                setCatError(false);
                              }}
                            />
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <p className="gz-count" aria-live="polite">
                    {catError ? 'Pick at least one category' : `${cats.size} selected`}
                  </p>
                </div>
                <label className="gz-consent">
                  <input type="checkbox" required /> I agree to receive updates about KILF 2027 and to the event rules.
                </label>
                <button className="gz-btn" type="submit" disabled={status === 'sending' || options === undefined}>
                  {status === 'sending' ? 'Sending…' : !price || price.isFree ? 'Register free ↗' : `Register & pay ${rupees(price.now)} ↗`}
                </button>
                {status === 'error' && (
                  <p className="gz-err" role="alert">
                    {errMsg || 'Something went wrong. Please try again, or email kilflife2027@gmail.com.'}
                  </p>
                )}
              </div>
            )}
          </form>
        </div>
      </section>

      {SHOW_COMPETE && (
      <section className="gz-sec" id="compete" aria-labelledby="gz-comp-h">
        <div className="gz-wrap">
          <div className="gz-head">
            <div>
              <p className="gz-lab">Compete</p>
              <h2 id="gz-comp-h">
                Fourteen ways <em>to win.</em>
              </h2>
            </div>
            <div className="gz-filters" role="tablist" aria-label="Competition type">
              {competitions.map((c) => (
                <button key={c.id} type="button" role="tab" aria-selected={filter === c.id} className={`gz-f${filter === c.id ? ' gz-on' : ''}`} onClick={() => setFilter(c.id)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div className="gz-cg gz-on" role="tabpanel">
            {active.items.map((c) => (
              <article key={c.title} className="gz-cc">
                <div className="gz-ci">
                  <Ic name={c.icon} />
                </div>
                <div className="gz-cb">
                  <h4>{c.title}</h4>
                  <p>{c.text}</p>
                  <div className="gz-meta">
                    <span>
                      <Ic name="calendar" size={14} /> {c.when}
                    </span>
                    {c.prize && (
                      <span>
                        <Ic name="award" size={14} /> {c.prize}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      )}

      {SHOW_LEARN && (
      <section className="gz-sec gz-alt" id="learn" aria-labelledby="gz-learn-h">
        <div className="gz-wrap">
          <p className="gz-lab">Learn & culture</p>
          <h2 id="gz-learn-h">
            Workshops, creators <em>and culture zones.</em>
          </h2>
          <div className="gz-wrapc">
            {workshops.map(([icon, label]) => (
              <span key={label} className="gz-lc2">
                <Ic name={icon} size={16} /> {label}
              </span>
            ))}
          </div>
          <div className="gz-zts">
            {zones.map(([icon, label]) => (
              <div key={label} className="gz-zt">
                <span>
                  <Ic name={icon} />
                </span>
                <b>{label}</b>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      <section className="gz-sec" id="join" aria-labelledby="gz-amb-h">
        <div className="gz-wrap">
          <div className="gz-box gz-amb2">
            <div>
              <p className="gz-lab">Campus ambassadors</p>
              <h3 id="gz-amb-h">Bring KILF to your campus.</h3>
              <p>One ambassador per college. Get friends registered, share KILF × Gen Z on Instagram, and stay connected with the team. Recognition and a certificate at the festival.</p>
            </div>
            <a className="gz-btn" href="#register" onClick={() => toggleCat('CAMPUS_AMBASSADOR', true)}>
              Become an ambassador ↗
            </a>
          </div>
        </div>
      </section>

      <section className="gz-sec gz-alt" id="dates" aria-labelledby="gz-dates-h">
        <div className="gz-wrap">
          <p className="gz-lab">Key dates</p>
          <h2 id="gz-dates-h">
            Mark <em>the calendar.</em>
          </h2>
          <ol className="gz-tl">
            {dates.map(([d, l]) => (
              <li key={d}>
                <i />
                <b>{d}</b>
                <span>{l}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="gz-sec" id="faq" aria-labelledby="gz-faq-h">
        <div className="gz-wrap gz-two">
          <div>
            <p className="gz-lab">FAQ</p>
            <h2 id="gz-faq-h">
              Good <em>questions.</em>
            </h2>
            <div className="gz-follow">
              <a className="gz-qr" href={instagramUrl} target="_blank" rel="noopener" aria-label="KILF × Gen Z on Instagram" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <div>
                <b>@kilf.life</b>
                <span>Scan to follow KILF × Gen Z on Instagram</span>
              </div>
            </div>
          </div>
          <div className="gz-faq">
            {faqs.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Ill name="waves" />
      <section className="gz-close" aria-labelledby="gz-close-h">
        <div className="gz-wrap">
          <img className="gz-clogo gz-lw" src={LOGO_WHITE} alt="" width={420} height={151} />
          <img className="gz-clogo gz-lc" src={LOGO_COLOR} alt="" width={420} height={151} />
          <h2 id="gz-close-h">
            PAUSE. <em>REFLECT.</em> THINK.
          </h2>
          <p className="gz-contact">
            <b>KILF × Gen Z</b> · <a href="mailto:kilflife2027@gmail.com">kilflife2027@gmail.com</a> · <a href="tel:+918547960348">+91 85479 60348</a>
            <br />
            <b>Youth Conveners</b> · Sayed Shihab · Anjali Suresh
          </p>
        </div>
      </section>
    </div>
  );
}
