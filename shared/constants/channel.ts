export const AUTHORIZED_CHANNEL = {
  channelId: 'UCKbTLYwThc5mbGC2XlhVePA',
  channelTitle: 'WeatherScope 24',
  channelHandle: '@weatherscope24',
  primaryMarket: 'Worldwide / Global',
  publishingLanguage: 'Natural American English',
  ownerTimezone: 'Asia/Karachi',
  shortsDailyTarget: 2,
  longFormWeeklyTarget: 3,
  autoPublishAllowed: false,
} as const;

export const BOOTSTRAPPED_OWNER_EMAIL = 'abdullah369248@gmail.com';

export function isAuthorizedChannelId(candidate: string): boolean {
  return typeof candidate === 'string' && candidate === AUTHORIZED_CHANNEL.channelId;
}

export const DEFAULT_VOICE_DIRECTION =
  'An authoritative adult male American English broadcast news voice. Deep, rich, mature baritone character, clear diction, confident delivery, professional international news presenter, suspenseful documentary storytelling, measured pacing, natural pauses, controlled urgency and excellent intelligibility. Sound serious and credible, never robotic, exaggerated or sensational.';

export const VOICE_CANDIDATES = [
  { id: 'Charon', note: 'Deep, grounded broadcast cadence (audition recommended)' },
  { id: 'Gacrux', note: 'Mature documentary timbre (audition recommended)' },
  { id: 'Alnilam', note: 'Measured, clear studio articulation (audition recommended)' },
  { id: 'Orus', note: 'Steady, authoritative news delivery (audition recommended)' },
  { id: 'Kore', note: 'Balanced studio diction (audition recommended)' },
] as const;

export const EXPORT_PRESETS = {
  SHORTS: {
    id: 'shorts_1080x1920',
    label: 'YouTube Shorts (9:16)',
    aspectRatio: '9:16',
    targetResolution: '1080x1920',
    previewResolution: '540x960',
  },
  LONG_FORM: {
    id: 'long_1920x1080',
    label: 'YouTube Long-Form (16:9)',
    aspectRatio: '16:9',
    targetResolution: '1920x1080',
    previewResolution: '960x540',
  },
} as const;

export interface AgentMetadata {
  number: number;
  id: string;
  name: string;
  autonomy: 'autonomous' | 'approval_required';
  summary: string;
  phase: number;
}

export const SPECIALIZED_AGENTS: readonly AgentMetadata[] = [
  { number: 1, id: 'global-weather-intelligence', name: 'Global Weather Intelligence', autonomy: 'autonomous', summary: 'Monitors official meteorological agencies (NWS, NHC, WMO, JMA) with source timestamps and uncertainty labels.', phase: 1 },
  { number: 2, id: 'live-trend-research', name: 'Live Trend Research', autonomy: 'autonomous', summary: 'Evaluates search demand, topic saturation, and global weather coverage opportunities.', phase: 5 },
  { number: 3, id: 'competitor-intelligence', name: 'Competitor Intelligence', autonomy: 'autonomous', summary: 'Analyzes global weather creator formats, hooks, and content gaps without copying.', phase: 6 },
  { number: 4, id: 'viewer-psychology', name: 'Viewer Psychology & Behavior', autonomy: 'autonomous', summary: 'Studies 3s/30s hooks, retention curves, CTR, and returning viewer patterns from authorized analytics.', phase: 8 },
  { number: 5, id: 'video-strategy-planner', name: 'Video Strategy Planner', autonomy: 'autonomous', summary: 'Schedules Shorts (up to 2/day) and Long-form (up to 3/week) planning targets.', phase: 5 },
  { number: 6, id: 'script-storytelling-director', name: 'Script & Storytelling Director', autonomy: 'autonomous', summary: 'Writes original American English broadcast documentary scripts with source notes.', phase: 5 },
  { number: 7, id: 'video-analysis-agent', name: 'Video Analysis Agent', autonomy: 'autonomous', summary: 'Inspects uploaded video/audio quality, dead air, aspect ratio, and visual pacing.', phase: 2 },
  { number: 8, id: 'professional-video-editor', name: 'Professional Video Editing Agent', autonomy: 'autonomous', summary: 'Manages non-destructive multi-track timeline, trim/split, lower thirds, and FFmpeg exports.', phase: 3 },
  { number: 9, id: 'professional-voice-director', name: 'Professional Voice Director', autonomy: 'autonomous', summary: 'Maintains consistent WeatherScope 24 male news presenter voice and pronunciation rules.', phase: 4 },
  { number: 10, id: 'audio-sound-engineer', name: 'Audio & Sound Design Engineer', autonomy: 'autonomous', summary: 'Balances voice intelligibility, ducking, EQ, normalization, and licensed SFX.', phase: 4 },
  { number: 11, id: 'subtitle-accessibility', name: 'Subtitle & Accessibility Agent', autonomy: 'autonomous', summary: 'Produces word/sentence-aligned SRT, VTT, and safe-zone captions without inventing spoken text.', phase: 3 },
  { number: 12, id: 'storyboard-weather-graphics', name: 'Visual Storyboard & Weather Graphics', autonomy: 'autonomous', summary: 'Plans scene-by-scene maps, charts, and clearly labeled illustrative vs observational visuals.', phase: 5 },
  { number: 13, id: 'thumbnail-branding-director', name: 'Thumbnail & Branding Director', autonomy: 'autonomous', summary: 'Designs honest, mobile-legible thumbnails aligned with WeatherScope 24 branding.', phase: 6 },
  { number: 14, id: 'youtube-seo-packaging', name: 'YouTube SEO & Packaging Agent', autonomy: 'autonomous', summary: 'Prepares truthful titles, descriptions, chapters, and separates evidence from estimates.', phase: 6 },
  { number: 15, id: 'fact-copyright-policy-safety', name: 'Fact, Copyright & Policy Safety', autonomy: 'approval_required', summary: 'Audits meteorological accuracy, media licensing, AI disclosure requirements, and policy risks.', phase: 5 },
  { number: 16, id: 'youtube-upload-publishing', name: 'YouTube Upload & Publishing Agent', autonomy: 'approval_required', summary: 'Executes OAuth-verified, channel-locked uploads only after explicit owner approval.', phase: 7 },
  { number: 17, id: 'youtube-analytics-retention', name: 'YouTube Analytics & Retention Analyst', autonomy: 'autonomous', summary: 'Retrieves private channel metrics by format and publication age (never fabricates zero values).', phase: 8 },
  { number: 18, id: 'self-improvement-learning', name: 'Self-Improvement & Channel Learning', autonomy: 'autonomous', summary: 'Logs post-publication outcomes, weekly reports, and controlled experiments.', phase: 8 },
] as const;

export type NavSectionId =
  | 'dashboard'
  | 'upload-video'
  | 'create-video'
  | 'video-editor'
  | 'voice-studio'
  | 'audio-design'
  | 'storyboard-graphics'
  | 'subtitles-studio'
  | 'thumbnail-studio'
  | 'weather-research'
  | 'competitor-intelligence'
  | 'seo-packaging'
  | 'viewer-psychology'
  | 'self-improvement'
  | 'publishing-queue'
  | 'analytics'
  | 'learning-history'
  | 'agent-activity'
  | 'youtube-connection'
  | 'vidiq-connection'
  | 'settings-security'
  | 'cost-usage'
  | 'skills-github';

export interface NavItemConfig {
  id: NavSectionId;
  order: number;
  labelEn: string;
  labelUr: string;
  group: 'command' | 'production' | 'intelligence' | 'governance';
}

export const NAV_ITEMS: readonly NavItemConfig[] = [
  { id: 'dashboard', order: 1, labelEn: 'AI CEO Dashboard', labelUr: 'اے آئی سی ای او ڈیش بورڈ', group: 'command' },
  { id: 'upload-video', order: 2, labelEn: 'Upload Video', labelUr: 'ویڈیو اپ لوڈ کریں', group: 'production' },
  { id: 'create-video', order: 3, labelEn: 'Create New Video', labelUr: 'نئی ویڈیو بنائیں', group: 'production' },
  { id: 'video-editor', order: 4, labelEn: 'Professional Video Editor', labelUr: 'پروفیشنل ویڈیو ایڈیٹر', group: 'production' },
  { id: 'voice-studio', order: 5, labelEn: 'Voice Studio', labelUr: 'وائس اسٹوڈیو', group: 'production' },
  { id: 'audio-design', order: 6, labelEn: 'Audio & Sound Design', labelUr: 'آڈیو اور ساؤنڈ ڈیزائن', group: 'production' },
  { id: 'storyboard-graphics', order: 7, labelEn: 'Storyboard & Weather Graphics', labelUr: 'اسٹوری بورڈ اور موسمی گرافکس', group: 'production' },
  { id: 'subtitles-studio', order: 8, labelEn: 'Subtitles Studio', labelUr: 'سب ٹائٹلز اسٹوڈیو', group: 'production' },
  { id: 'thumbnail-studio', order: 9, labelEn: 'Thumbnail Studio', labelUr: 'تھمب نیل اسٹوڈیو', group: 'production' },
  { id: 'weather-research', order: 10, labelEn: 'Global Weather Research', labelUr: 'عالمی موسمی تحقیق', group: 'intelligence' },
  { id: 'competitor-intelligence', order: 11, labelEn: 'Competitor Intelligence', labelUr: 'مسابقتی تجزیہ', group: 'intelligence' },
  { id: 'seo-packaging', order: 12, labelEn: 'SEO & Packaging', labelUr: 'ایس ای او اور پیکجنگ', group: 'intelligence' },
  { id: 'viewer-psychology', order: 13, labelEn: 'Viewer Psychology', labelUr: 'ناظرین کی نفسیات', group: 'intelligence' },
  { id: 'self-improvement', order: 14, labelEn: 'Self-Improvement', labelUr: 'خودکار بہتری', group: 'intelligence' },
  { id: 'publishing-queue', order: 15, labelEn: 'Publishing Queue', labelUr: 'اشاعت کی قطار', group: 'command' },
  { id: 'analytics', order: 16, labelEn: 'Analytics', labelUr: 'تجزیات', group: 'intelligence' },
  { id: 'learning-history', order: 17, labelEn: 'Learning History', labelUr: 'سیکھنے کی تاریخ', group: 'intelligence' },
  { id: 'agent-activity', order: 18, labelEn: 'Agent Activity', labelUr: 'ایجنٹ کی سرگرمی', group: 'command' },
  { id: 'skills-github', order: 19, labelEn: 'Skills & GitHub', labelUr: 'اسکلز اور گٹ ہب', group: 'governance' },
  { id: 'youtube-connection', order: 20, labelEn: 'YouTube Connection', labelUr: 'یوٹیوب کنکشن', group: 'governance' },
  { id: 'vidiq-connection', order: 21, labelEn: 'vidIQ Connection', labelUr: 'ود آئی کیو کنکشن', group: 'governance' },
  { id: 'settings-security', order: 22, labelEn: 'Settings & Security', labelUr: 'ترتیبات اور سیکیورٹی', group: 'governance' },
  { id: 'cost-usage', order: 23, labelEn: 'Cost & Usage', labelUr: 'لاگت اور استعمال', group: 'governance' },
] as const;
