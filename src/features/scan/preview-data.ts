import type { PublicTag } from './data';

/**
 * A stand-in tag for /t/preview.
 *
 * The scan page's active state is the one nearly every visitor sees, and it
 * cannot be looked at without a real activated tag in the database. This
 * gives the design something to render against, with the same shape
 * get_public_tag returns, so the page code is exercised rather than mocked.
 *
 * The route that uses it refuses to exist in production.
 */
export const PREVIEW_TAGS: Record<string, PublicTag> = {
  car: {
    state: 'active',
    type: 'car',
    typeName: { ar: 'سيارة', en: 'Car' },
    title: { ar: 'تواصل مع مالك السيارة', en: 'Contact the car owner' },
    icon: 'car',
    details: {
      make: 'Toyota',
      model: 'Camry',
      colour: 'أبيض',
      plate_masked: '••21',
      plate_letters_ar: 'ا ب د',
    },
    reasons: [
      { key: 'blocking', label: { ar: 'السيارة تسد الطريق', en: 'Blocking my car' }, icon: 'ban' },
      { key: 'lights_on', label: { ar: 'الأنوار مضاءة', en: 'Lights left on' }, icon: 'lightbulb' },
      { key: 'window_open', label: { ar: 'النافذة مفتوحة', en: 'Window open' }, icon: 'window' },
      { key: 'door_open', label: { ar: 'الباب أو الصندوق مفتوح', en: 'Door or boot open' }, icon: 'door-open' },
      { key: 'tyre', label: { ar: 'إطار فارغ', en: 'Flat tyre' }, icon: 'tyre' },
      { key: 'leak', label: { ar: 'تسرب وقود أو زيت', en: 'Fuel or oil leak' }, icon: 'droplet' },
      { key: 'damage', label: { ar: 'تعرضت لصدمة', en: 'Car was hit' }, icon: 'alert' },
      { key: 'towing', label: { ar: 'على وشك السحب', en: 'About to be towed' }, icon: 'truck' },
      { key: 'other', label: { ar: 'سبب آخر', en: 'Something else' }, icon: 'message' },
    ],
    allowMessage: true,
    allowCall: false,
    allowPhoto: true,
    showEmergency: true,
    hasMedical: false,
    statusMessage: 'أعود خلال ٥ دقائق',
  },

  motorcycle: {
    state: 'active',
    type: 'motorcycle',
    typeName: { ar: 'دراجة نارية', en: 'Motorbike' },
    title: { ar: 'تواصل مع مالك الدراجة', en: 'Contact the bike owner' },
    icon: 'bike',
    details: { make: 'Honda', model: 'CB500', colour: 'أسود', plate_masked: '••77' },
    reasons: [
      { key: 'blocking', label: { ar: 'الدراجة تسد الطريق', en: 'Blocking my way' }, icon: 'ban' },
      { key: 'tyre', label: { ar: 'إطار فارغ', en: 'Flat tyre' }, icon: 'tyre' },
      { key: 'damage', label: { ar: 'تعرضت لصدمة', en: 'It was hit' }, icon: 'alert' },
      { key: 'towing', label: { ar: 'على وشك السحب', en: 'About to be towed' }, icon: 'truck' },
      { key: 'other', label: { ar: 'سبب آخر', en: 'Something else' }, icon: 'message' },
    ],
    allowMessage: true,
    allowCall: false,
    allowPhoto: true,
    showEmergency: true,
    hasMedical: false,
    statusMessage: null,
  },

  pet: {
    state: 'lost',
    type: 'pet',
    typeName: { ar: 'حيوان أليف', en: 'Pet' },
    title: { ar: 'وجدت هذا الحيوان؟', en: 'Found this pet?' },
    icon: 'paw',
    details: { nickname: 'مشمش', colour: 'برتقالي', details: 'قط، ودود' },
    reasons: [
      { key: 'found', label: { ar: 'وجدت هذا', en: 'I found this' }, icon: 'search' },
      { key: 'other', label: { ar: 'سبب آخر', en: 'Something else' }, icon: 'message' },
    ],
    allowMessage: true,
    allowCall: false,
    allowPhoto: true,
    showEmergency: false,
    hasMedical: false,
    statusMessage: null,
  },

  home: {
    state: 'active',
    type: 'home',
    typeName: { ar: 'المنزل والباب', en: 'Home and door' },
    title: { ar: 'تواصل مع صاحب المنزل', en: 'Contact the resident' },
    icon: 'door',
    details: {},
    reasons: [
      { key: 'delivery', label: { ar: 'توصيل عند الباب', en: 'Delivery at the door' }, icon: 'package' },
      { key: 'visitor', label: { ar: 'أنا زائر', en: 'I am a visitor' }, icon: 'user' },
      { key: 'home_open', label: { ar: 'الباب مفتوح', en: 'Door left open' }, icon: 'door-open' },
      { key: 'home_leak', label: { ar: 'تسرب ماء', en: 'Water leak' }, icon: 'droplet' },
      { key: 'other', label: { ar: 'سبب آخر', en: 'Something else' }, icon: 'message' },
    ],
    allowMessage: true,
    allowCall: false,
    allowPhoto: true,
    showEmergency: true,
    hasMedical: false,
    statusMessage: null,
  },

  paused: { state: 'paused', type: 'car' },
  retired: { state: 'retired' },
  new: { state: 'not_activated', type: 'car' },
};
