import type { InfographicWidget, SceneItem, VoiceEmotion } from '../types/studio';
import { resolveSceneWidget } from './cartoonScenes';
import { getSceneSpokenText } from './manualStoryParser';

export interface SceneBeat {
  range: string;
  label: string;
  detail: string;
}

export interface SceneVisualBreakdown {
  widget: InfographicWidget;
  timecode: string;
  environment: string;
  props: string[];
  characterPose: string;
  emotionLabel: string;
  beats: SceneBeat[];
  spokenLine: string;
  cameraLabel: string;
  sfxLabel: string;
  transitionLabel: string;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const EMOTION_LABELS: Record<VoiceEmotion, string> = {
  happy: 'Happy & Warm',
  confidence: 'Confident',
  motivation: 'Motivated & High Energy',
  surprise: 'Surprised / Curious',
  love: 'Emotional & Caring',
  sad: 'Emotional / Low',
  angry: 'Intense',
  suspense: 'Suspenseful',
  fear: 'Tense',
  calm: 'Calm & Soft',
  sarcasm: 'Playful / Witty',
  neutral: 'Conversational',
  nervous: 'Nervous / Hesitant',
  disappointed: 'Disappointed',
  laughter: 'Cheerful / Laughing',
  crying: 'Tearful / Deep',
};

const WIDGET_META: Record<
  InfographicWidget,
  {
    environment: string;
    pose: string;
    props: string[];
    beats: (title: string) => [string, string, string, string];
  }
> = {
  'indore-intro': {
    environment: 'Indore evening street with Rajwada heritage arch, fairy lights, streetlights & moving car headlights',
    pose: 'Waving & welcoming viewers',
    props: ['Rajwada Arch', 'Streetlights', 'Moving Car', 'Steaming Chai Counter'],
    beats: () => [
      'Twilight Indore skyline fades in with glowing fairy lights',
      'Car headlights sweep past the road as host waves & speaks',
      'Camera glides toward hot steaming kulhad chai tapri',
      'Location badge settles & scene smoothly transitions',
    ],
  },
  'brand-reveal': {
    environment: 'Luxury black & golden studio with rotating god-rays, floating particles & doorstep road',
    pose: 'Serving hot chai proudly',
    props: ['Rotating God-Rays', 'Golden Particles', 'Hero Tea Cup', 'Delivery Scooter'],
    beats: () => [
      'Golden dust particles rise out of dark spotlight',
      'Hero black-and-gold steaming cup reveals CHUSKIFY title',
      '2D delivery scooter rides across the road to doorstep',
      'Host presents cup with confident lip-sync & brand chime',
    ],
  },
  'confusion-problem': {
    environment: 'Warm dramatic studio backdrop spotlighting the puzzled host & floating calendar card',
    pose: 'Shrugging & scratching head',
    props: ['Question Calendar Card', 'Bouncing ? Marks', 'Sweat Drop'],
    beats: () => [
      'LAUNCH DATE? calendar card pops in on the opposite side',
      'Host shrugs with widened eyes & animated sweat drop',
      'Three golden question marks bounce overhead in sync',
      'Hook holds for suspense before sliding to voting',
    ],
  },
  'calendar-voting': {
    environment: 'Interactive dark-gold studio board featuring a ring-bound 4×2 launch date flip calendar',
    pose: 'Pointing to dates & inviting comments',
    props: ['Flip Calendar Grid', 'Glowing Date Ring', 'Live Comment Bubble'],
    beats: () => [
      'Ring-bound launch calendar opens with bold gold header',
      'Highlighter jumps across dates one by one with glow',
      'Floating audience comment bubble echoes selected date',
      'Host points & encourages viewers to vote in comments',
    ],
  },
  'emotional-kitchen': {
    environment: 'Warm sunlit Indian chai kitchen with hanging lamp, wooden counter & pouring teapot',
    pose: 'Serving with warm smile & heart',
    props: ['Pouring Teapot', 'Amber Tea Stream', 'Kulhad Cup', 'Smartphone REGISTERED'],
    beats: () => [
      'Warm Edison bulb & sunlight beam illuminate the counter',
      'Teapot pours continuous amber chai stream into cup',
      'Phone screen pops up green REGISTERED ✓ confirmation',
      'Glowing heart rises gently as host speaks warmly',
    ],
  },
  'final-ending': {
    environment: 'Grand finale stage with golden spotlight, confetti sparkles & CHUSKIFY brand emblem',
    pose: 'Cheering with both arms raised',
    props: ['Hero Cup Emblem', 'Date Range Strip', 'COMING SOON Pill', 'Golden Sparkles'],
    beats: () => [
      'Spotlight blooms with falling golden celebration sparkles',
      'Steaming CHUSKIFY logo & tagline slam smoothly into view',
      'Voting date strip appears right beneath the tagline',
      'COMING SOON IN INDORE pill bounces as host cheers',
    ],
  },
  security: {
    environment: 'Cyber defense studio grid with glowing shield aura & blocked attack packets',
    pose: 'Holding protective emerald shield',
    props: ['Pulsing Shield', 'Padlock Emblem', 'Blocked Red Packets'],
    beats: () => [
      'Threat packets fly inward from the left edge',
      'Host raises glowing shield; aura pulses on impact',
      'Lock icon shines steady inside the verified barrier',
      'Status chip confirms app security before cut',
    ],
  },
  auth: {
    environment: 'Modern dark gateway stage with scanning login card & verification beam',
    pose: 'Pointing toward auth screen',
    props: ['Auth Gateway Card', 'Scanner Beam', 'mTLS Verified Badge'],
    beats: () => [
      'Login gateway panel slides in with masked fields',
      'Horizontal purple scanner beam sweeps top to bottom',
      'mTLS VERIFIED ✓ green badge pops in cleanly',
      'Host points to verification before transition',
    ],
  },
  backend: {
    environment: 'Server architecture stage with 3 pulsing cloud racks & flowing data packets',
    pose: 'Explaining & gesturing at servers',
    props: ['3 Server Towers', 'Blinking LEDs', 'Moving Data Orbs'],
    beats: () => [
      'Three backend towers rise cleanly with glowing rails',
      'LED indicators ripple in rhythm across each rack',
      'Data orbs stream smoothly from tower to tower',
      'Supporting key-point badges fade in on the side',
    ],
  },
  uiux: {
    environment: 'Sleek creator studio displaying live ⌘K command bar & interactive highlights',
    pose: 'Waving & demonstrating UI',
    props: ['⌘K Command Palette', 'Typing Cursor', 'Row Highlighter'],
    beats: () => [
      'Command palette modal animates smoothly into place',
      'Search command types itself character by character',
      'Highlight bar cycles cleanly through action items',
      'Host guides viewer eyes toward the key takeaway',
    ],
  },
  'chai-prep': {
    environment: 'Cozy black-and-amber masala chai counter with warm glowing aura & steam curls',
    pose: 'Serving hot steaming cup',
    props: ['Hero Chai Cup', 'Saucer', 'Swirling Steam', 'Spice Particles'],
    beats: () => [
      'Warm amber aura expands behind the wooden counter',
      'Hot kulhad cup rests with glistening tea crema surface',
      'Three stylized steam curls rise & wave continuously',
      'Supporting flavor chips pop in around the cup',
    ],
  },
  orders: {
    environment: 'Fast fulfillment kitchen stage with animated conveyor belt & live order boxes',
    pose: 'Serving orders cheerfully',
    props: ['Conveyor Belt', 'Order Tickets #101–103', 'LIVE → DONE Flip'],
    beats: () => [
      'Animated conveyor track locks across the studio floor',
      'Order boxes slide smoothly left to right',
      'Each ticket flips from LIVE amber to DONE emerald',
      'Host narrates speed & kitchen readiness',
    ],
  },
  website: {
    environment: 'Product showcase desk with floating browser frame & pulsing ORDER NOW button',
    pose: 'Pointing to order screen',
    props: ['Browser Frame', 'URL Bar', 'Pulsing CTA Button'],
    beats: () => [
      'Clean browser mockup glides into the stage center',
      'Address bar highlights brand domain cleanly',
      'ORDER NOW button pulses gently to draw attention',
      'Key product benefits pop in neatly beside screen',
    ],
  },
  voting: {
    environment: 'Interactive community poll stage with rising animated progress bars',
    pose: 'Waving & asking audience',
    props: ['3 Live Poll Bars', 'Label Tags', 'Count-Up Fill'],
    beats: () => [
      'Three blank poll tracks appear with topic labels',
      'Colored bars smoothly fill upward to final percentages',
      'Top choice glows gold to highlight winner',
      'Host encourages viewers to drop their pick below',
    ],
  },
  reveal: {
    environment: 'Impact reveal stage with spotlight burst & animated slam-in stamp badge',
    pose: 'Cheering excitedly',
    props: ['Slam Stamp Banner', 'Burst Glow', 'Highlight Chips'],
    beats: (title) => [
      'Spotlight charges up with tight focus glow',
      `${title} stamp slams onto stage with crisp bounce`,
      'Supporting key-point badges lock in around host',
      'Scene holds briefly for strong visual recall',
    ],
  },
};

export function buildSceneVisualBreakdown(
  scene: SceneItem,
  startSec: number
): SceneVisualBreakdown {
  const widget = resolveSceneWidget(scene.infographicWidget, scene.title, scene.order);
  const meta = WIDGET_META[widget] || WIDGET_META.reveal;
  const dur = Math.max(1, (scene.trimEnd || scene.duration) - (scene.trimStart || 0));
  const endSec = startSec + dur;
  const rawBeats = meta.beats(scene.title);

  const b1 = startSec + dur * 0.25;
  const b2 = startSec + dur * 0.55;
  const b3 = startSec + dur * 0.8;

  const emotion: VoiceEmotion = scene.emotion || 'happy';

  return {
    widget,
    timecode: `${fmtSec(startSec)} – ${fmtSec(endSec)}`,
    environment: scene.customImageUrl
      ? 'Custom uploaded / AI-generated full-bleed background with Ken Burns motion'
      : meta.environment,
    props: scene.customImageUrl ? ['Custom Media Layer', 'Animated Headline', 'Synced Subtitles'] : meta.props,
    characterPose: scene.mascotEnabled === false ? 'Character hidden (visual-only shot)' : meta.pose,
    emotionLabel: EMOTION_LABELS[emotion] || 'Conversational',
    beats: [
      { range: `${fmtSec(startSec)}–${fmtSec(b1)}`, label: 'Open', detail: rawBeats[0] },
      { range: `${fmtSec(b1)}–${fmtSec(b2)}`, label: 'Action', detail: rawBeats[1] },
      { range: `${fmtSec(b2)}–${fmtSec(b3)}`, label: 'Highlight', detail: rawBeats[2] },
      { range: `${fmtSec(b3)}–${fmtSec(endSec)}`, label: 'Exit', detail: rawBeats[3] },
    ],
    spokenLine: getSceneSpokenText(scene),
    cameraLabel: scene.cameraMovement || 'Smooth 2D push-in',
    sfxLabel: scene.soundEffects || 'Transition whoosh',
    transitionLabel: (scene.transition || 'fade').toUpperCase(),
  };
}
