import type { UILanguage } from '../types/index.ts';

interface Dictionary {
  brandTitle: string;
  channelLockedLabel: string;
  ownerApprovalNotice: string;
  signInRequired: string;
  signInButton: string;
  signOutButton: string;
  allModules: string;
  navHome: string;
  navUpload: string;
  navQueue: string;
  navSecurity: string;
  pendingApprovals: string;
  activeJobs: string;
  recentUploads: string;
  latestAnalytics: string;
  strategyTargets: string;
  importantWarnings: string;
  connectionStatus: string;
  channelIdentity: string;
  dispatchJob: string;
  createProject: string;
  noAutoPublish: string;
  scriptLanguageNote: string;
}

const EN: Dictionary = {
  brandTitle: 'WeatherScope 24 AI CEO',
  channelLockedLabel: 'Single-Channel Lock Active',
  ownerApprovalNotice: 'Owner approval is mandatory before any upload, schedule, metadata edit, or paid operation.',
  signInRequired: 'Sign in with the verified WeatherScope 24 owner Google account to unlock persistent newsroom state.',
  signInButton: 'Sign in with Google',
  signOutButton: 'Sign out',
  allModules: 'Modules',
  navHome: 'Dashboard',
  navUpload: 'Upload',
  navQueue: 'Queue',
  navSecurity: 'Security',
  pendingApprovals: 'Pending Approvals',
  activeJobs: 'Active Video Jobs',
  recentUploads: 'Recent Uploads',
  latestAnalytics: 'Latest Analytics',
  strategyTargets: 'Editorial Strategy Targets',
  importantWarnings: 'Operational & Safety Warnings',
  connectionStatus: 'Connection Status',
  channelIdentity: 'Authorized Channel Identity',
  dispatchJob: 'Dispatch Agent Task',
  createProject: 'New Video Project',
  noAutoPublish: 'Planning targets only. Automatic publishing is permanently disabled.',
  scriptLanguageNote: 'Interface language switches UI labels only. Final broadcast scripts and narration remain in Natural American English.',
};

const UR: Dictionary = {
  brandTitle: 'ویدر اسکوپ 24 اے آئی سی ای او',
  channelLockedLabel: 'سنگل چینل لاک فعال ہے',
  ownerApprovalNotice: 'کسی بھی ویڈیو اپ لوڈ، شیڈولنگ، میٹا ڈیٹا تبدیلی یا ادائیگی والے عمل سے پہلے مالک کی منظوری لازمی ہے۔',
  signInRequired: 'نیوز روم کا مستقل ڈیٹا کھولنے کے لیے ویدر اسکوپ 24 کے تصدیق شدہ گوگل اکاؤنٹ سے سائن ان کریں۔',
  signInButton: 'گوگل کے ذریعے سائن ان کریں',
  signOutButton: 'سائن آؤٹ',
  allModules: 'ماڈیولز',
  navHome: 'ڈیش بورڈ',
  navUpload: 'اپ لوڈ',
  navQueue: 'قطار',
  navSecurity: 'سیکیورٹی',
  pendingApprovals: 'زیر التواء منظوریاں',
  activeJobs: 'فعال ویڈیو جابز',
  recentUploads: 'حالیہ اپ لوڈز',
  latestAnalytics: 'تازہ ترین تجزیات',
  strategyTargets: 'ادارتی حکمت عملی کے اہداف',
  importantWarnings: 'اہم حفاظتی اور آپریشنل انتباہات',
  connectionStatus: 'کنکشن کی صورتحال',
  channelIdentity: 'مجاز چینل کی شناخت',
  dispatchJob: 'ایجنٹ کو کام تفویض کریں',
  createProject: 'نیا ویڈیو پروجیکٹ',
  noAutoPublish: 'یہ صرف منصوبہ بندی کے اہداف ہیں۔ خودکار اشاعت مستقل طور پر بند ہے۔',
  scriptLanguageNote: 'زبان کی تبدیلی صرف انٹرفیس کے لیے ہے۔ حتمی اسکرپٹ اور آواز قدرتی امریکی انگریزی میں ہی رہیں گی۔',
};

export function getCopy(lang: UILanguage): Dictionary {
  return lang === 'ur' ? UR : EN;
}
