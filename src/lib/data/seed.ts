/**
 * Fallback content, identical to the starter data in
 * supabase/migrations/0001_init.sql.
 *
 * The site reads the database first and falls back to these rows when
 * Supabase is unreachable or the keys are not filled in yet, so the design
 * can be reviewed and the build never fails on a missing connection.
 * Nothing here is a second source of truth: when the database answers,
 * the database wins.
 */
import type {
  ContactReasonRow,
  FaqRow,
  ProductRow,
  ProductVariantRow,
  ShippingZoneRow,
  TagTypeRow,
  VariantContentRow,
} from '@/lib/supabase/types';

export const SEED_TAG_TYPES: TagTypeRow[] = [
  {
    key: 'car',
    name: { en: 'Car', ar: 'سيارة' },
    scan_title: { en: 'Contact the car owner', ar: 'تواصل مع مالك السيارة' },
    icon: 'car',
    fields: ['nickname', 'make', 'model', 'colour', 'plate'],
    public_fields: ['make', 'model', 'colour', 'plate'],
    is_vehicle: true,
    sort_order: 1,
    is_active: true,
  },
  {
    key: 'motorcycle',
    name: { en: 'Motorbike', ar: 'دراجة نارية' },
    scan_title: { en: 'Contact the bike owner', ar: 'تواصل مع مالك الدراجة' },
    icon: 'bike',
    fields: ['nickname', 'make', 'model', 'colour', 'plate'],
    public_fields: ['make', 'model', 'colour', 'plate'],
    is_vehicle: true,
    sort_order: 2,
    is_active: true,
  },
  {
    key: 'home',
    name: { en: 'Home and door', ar: 'المنزل والباب' },
    scan_title: { en: 'Contact the resident', ar: 'تواصل مع صاحب المنزل' },
    icon: 'door',
    fields: ['nickname', 'details'],
    public_fields: [],
    is_vehicle: false,
    sort_order: 3,
    is_active: true,
  },
  {
    key: 'item',
    name: { en: 'Bag, keys or item', ar: 'حقيبة أو مفاتيح أو غرض' },
    scan_title: { en: 'Found this item?', ar: 'وجدت هذا الغرض؟' },
    icon: 'key',
    fields: ['nickname', 'colour', 'details'],
    public_fields: ['nickname', 'colour'],
    is_vehicle: false,
    sort_order: 4,
    is_active: true,
  },
  {
    key: 'pet',
    name: { en: 'Pet', ar: 'حيوان أليف' },
    scan_title: { en: 'Found this pet?', ar: 'وجدت هذا الحيوان؟' },
    icon: 'paw',
    fields: ['nickname', 'colour', 'details'],
    public_fields: ['nickname', 'colour', 'details'],
    is_vehicle: false,
    sort_order: 5,
    is_active: true,
  },
];

export const SEED_CONTACT_REASONS: ContactReasonRow[] = [
  {
    key: 'blocking',
    label: { en: 'Blocking my car', ar: 'السيارة تسد الطريق' },
    message: {
      en: 'Your vehicle is blocking someone. Please move it.',
      ar: 'مركبتك تعيق شخصًا آخر. يرجى تحريكها.',
    },
    icon: 'ban',
    is_emergency: false,
    is_urgent: true,
    is_active: true,
  },
  {
    key: 'lights_on',
    label: { en: 'Lights left on', ar: 'الأنوار مضاءة' },
    message: { en: 'Your lights are on.', ar: 'أنوار مركبتك مضاءة.' },
    icon: 'lightbulb',
    is_emergency: false,
    is_urgent: false,
    is_active: true,
  },
  {
    key: 'window_open',
    label: { en: 'Window open', ar: 'النافذة مفتوحة' },
    message: { en: 'A window is open on your vehicle.', ar: 'نافذة مركبتك مفتوحة.' },
    icon: 'window',
    is_emergency: false,
    is_urgent: false,
    is_active: true,
  },
  {
    key: 'door_open',
    label: { en: 'Door or boot open', ar: 'الباب أو الصندوق مفتوح' },
    message: {
      en: 'A door or the boot is open.',
      ar: 'أحد أبواب مركبتك أو الصندوق مفتوح.',
    },
    icon: 'door-open',
    is_emergency: false,
    is_urgent: true,
    is_active: true,
  },
  {
    key: 'tyre',
    label: { en: 'Flat tyre', ar: 'إطار فارغ' },
    message: {
      en: 'One of your tyres looks flat.',
      ar: 'يبدو أن أحد إطارات مركبتك فارغ.',
    },
    icon: 'tyre',
    is_emergency: false,
    is_urgent: false,
    is_active: true,
  },
  {
    key: 'leak',
    label: { en: 'Fuel or oil leak', ar: 'تسرب وقود أو زيت' },
    message: {
      en: 'Something is leaking from your vehicle. Please check it now.',
      ar: 'يوجد تسرب من مركبتك. يرجى التحقق فورًا.',
    },
    icon: 'droplet',
    is_emergency: false,
    is_urgent: true,
    is_active: true,
  },
  {
    key: 'damage',
    label: { en: 'Car was hit', ar: 'تعرضت لصدمة' },
    message: {
      en: 'Your vehicle was hit or scratched.',
      ar: 'تعرضت مركبتك لصدمة أو خدش.',
    },
    icon: 'alert',
    is_emergency: false,
    is_urgent: true,
    is_active: true,
  },
  {
    key: 'towing',
    label: { en: 'About to be towed', ar: 'على وشك السحب' },
    message: {
      en: 'Your vehicle may be towed. Please come now.',
      ar: 'قد يتم سحب مركبتك. يرجى الحضور الآن.',
    },
    icon: 'truck',
    is_emergency: false,
    is_urgent: true,
    is_active: true,
  },
  {
    key: 'delivery',
    label: { en: 'Delivery at the door', ar: 'توصيل عند الباب' },
    message: { en: 'A delivery is at your door.', ar: 'يوجد توصيل عند بابك.' },
    icon: 'package',
    is_emergency: false,
    is_urgent: true,
    is_active: true,
  },
  {
    key: 'found',
    label: { en: 'I found this', ar: 'وجدت هذا' },
    message: { en: 'Someone found your item.', ar: 'عثر شخص على غرضك.' },
    icon: 'search',
    is_emergency: false,
    is_urgent: true,
    is_active: true,
  },
  {
    key: 'other',
    label: { en: 'Something else', ar: 'سبب آخر' },
    message: { en: 'Someone sent you a message.', ar: 'أرسل لك شخص رسالة.' },
    icon: 'message',
    is_emergency: false,
    is_urgent: false,
    is_active: true,
  },
];

/** Which reasons appear for which tag type, in order. */
export const SEED_TYPE_REASONS: Record<string, string[]> = {
  car: ['blocking', 'lights_on', 'window_open', 'door_open', 'tyre', 'leak', 'damage', 'towing', 'other'],
  motorcycle: ['blocking', 'lights_on', 'tyre', 'leak', 'damage', 'towing', 'other'],
  home: ['delivery', 'door_open', 'leak', 'other'],
  item: ['found', 'other'],
  pet: ['found', 'other'],
};

type SeedProduct = ProductRow & {
  variants: (ProductVariantRow & { contents: VariantContentRow[] })[];
};

function product(
  slug: string,
  kind: ProductRow['kind'],
  category: string,
  name: { en: string; ar: string },
  summary: { en: string; ar: string },
  badge: { en: string; ar: string } | null,
  sort: number,
  variants: { sku: string; name: { en: string; ar: string }; price: number; contents: [string, string, number][] }[],
): SeedProduct {
  const id = `seed-${slug}`;
  return {
    id,
    slug,
    kind,
    category,
    name,
    summary,
    description: {},
    badge,
    seo: {},
    is_active: true,
    sort_order: sort,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    variants: variants.map((v, i) => ({
      id: `${id}-${v.sku}`,
      product_id: id,
      sku: v.sku,
      name: v.name,
      price_halalas: v.price,
      compare_at_halalas: null,
      stock_qty: 500,
      low_stock_at: 20,
      is_active: true,
      sort_order: i + 1,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      contents: v.contents.map(([tag_type, form, qty]) => ({
        variant_id: `${id}-${v.sku}`,
        tag_type,
        form,
        qty,
      })),
    })),
  };
}

export const SEED_PRODUCTS: SeedProduct[] = [
  product(
    'car-tag',
    'single',
    'car',
    { en: 'Car windscreen tag', ar: 'ملصق زجاج السيارة' },
    {
      en: 'People can reach you about your car',
      ar: 'ليتمكن الناس من التواصل بشأن سيارتك',
    },
    { en: 'Most popular', ar: 'الأكثر طلبًا' },
    1,
    [
      { sku: 'CAR-1', name: { en: 'Single', ar: 'قطعة واحدة' }, price: 4900, contents: [['car', 'windscreen', 1]] },
      { sku: 'CAR-2', name: { en: 'Pack of 2', ar: 'قطعتان' }, price: 6900, contents: [['car', 'windscreen', 2]] },
    ],
  ),
  product(
    'motorbike-tag',
    'single',
    'bike',
    { en: 'Motorbike and helmet tag', ar: 'ملصق الدراجة والخوذة' },
    { en: 'Small and weatherproof', ar: 'صغير ومقاوم للعوامل الجوية' },
    null,
    2,
    [{ sku: 'BIKE-1', name: { en: 'Single', ar: 'قطعة واحدة' }, price: 4900, contents: [['motorcycle', 'sticker', 1]] }],
  ),
  product(
    'keyring-tag',
    'single',
    'items',
    { en: 'Keyring tag', ar: 'ميدالية مفاتيح' },
    { en: 'Get lost keys back', ar: 'لاستعادة مفاتيحك المفقودة' },
    null,
    3,
    [{ sku: 'KEY-1', name: { en: 'Single', ar: 'قطعة واحدة' }, price: 4900, contents: [['item', 'keyring', 1]] }],
  ),
  product(
    'luggage-tag',
    'single',
    'items',
    { en: 'Luggage tag', ar: 'بطاقة أمتعة' },
    { en: 'For bags and suitcases', ar: 'للحقائب وحقائب السفر' },
    null,
    4,
    [{ sku: 'LUG-1', name: { en: 'Single', ar: 'قطعة واحدة' }, price: 4900, contents: [['item', 'luggage', 1]] }],
  ),
  product(
    'item-sticker',
    'single',
    'items',
    { en: 'Small item stickers', ar: 'ملصقات صغيرة للأغراض' },
    { en: 'For phones, laptops and bottles', ar: 'للهواتف والحواسيب والقوارير' },
    null,
    5,
    [{ sku: 'ITEM-3', name: { en: 'Sheet of 3', ar: 'ورقة من 3' }, price: 4900, contents: [['item', 'sticker', 3]] }],
  ),
  product(
    'door-tag',
    'single',
    'home',
    { en: 'Smart door tag', ar: 'ملصق الباب الذكي' },
    {
      en: 'Visitors and couriers reach you by scan',
      ar: 'يتواصل معك الزوار والمندوبون بالمسح',
    },
    null,
    6,
    [{ sku: 'DOOR-1', name: { en: 'Single', ar: 'قطعة واحدة' }, price: 5900, contents: [['home', 'door', 1]] }],
  ),
  product(
    'pet-tag',
    'single',
    'pets',
    { en: 'Pet tag', ar: 'بطاقة الحيوان الأليف' },
    { en: 'Help your pet get home', ar: 'ساعد حيوانك على العودة' },
    null,
    7,
    [{ sku: 'PET-1', name: { en: 'Single', ar: 'قطعة واحدة' }, price: 4900, contents: [['pet', 'pet', 1]] }],
  ),
  product(
    'starter-pack',
    'bundle',
    'packs',
    { en: 'Starter pack', ar: 'باقة البداية' },
    { en: 'Car, keys and a bag', ar: 'السيارة والمفاتيح والحقيبة' },
    null,
    8,
    [
      {
        sku: 'PACK-START',
        name: { en: '3 tags', ar: '3 ملصقات' },
        price: 11900,
        contents: [
          ['car', 'windscreen', 1],
          ['item', 'keyring', 1],
          ['item', 'luggage', 1],
        ],
      },
    ],
  ),
  product(
    'family-pack',
    'bundle',
    'packs',
    { en: 'Family pack', ar: 'باقة العائلة' },
    { en: 'Two cars, keys and luggage', ar: 'سيارتان ومفاتيح وأمتعة' },
    { en: 'Best value', ar: 'أفضل قيمة' },
    9,
    [
      {
        sku: 'PACK-FAMILY',
        name: { en: '6 tags', ar: '6 ملصقات' },
        price: 19900,
        contents: [
          ['car', 'windscreen', 2],
          ['item', 'keyring', 2],
          ['item', 'luggage', 2],
        ],
      },
    ],
  ),
  product(
    'home-pack',
    'bundle',
    'packs',
    { en: 'Home pack', ar: 'باقة المنزل' },
    { en: 'Door, keys and daily items', ar: 'الباب والمفاتيح والأغراض اليومية' },
    null,
    10,
    [
      {
        sku: 'PACK-HOME',
        name: { en: '5 tags', ar: '5 ملصقات' },
        price: 12900,
        contents: [
          ['home', 'door', 1],
          ['item', 'keyring', 1],
          ['item', 'sticker', 3],
        ],
      },
    ],
  ),
  product(
    'travel-pack',
    'bundle',
    'packs',
    { en: 'Travel pack', ar: 'باقة السفر' },
    { en: 'Suitcases, backpack and devices', ar: 'الحقائب والأجهزة' },
    null,
    11,
    [
      {
        sku: 'PACK-TRAVEL',
        name: { en: '5 tags', ar: '5 ملصقات' },
        price: 12900,
        contents: [
          ['item', 'luggage', 2],
          ['item', 'sticker', 3],
        ],
      },
    ],
  ),
];

export const SEED_SHIPPING_ZONES: ShippingZoneRow[] = [
  {
    id: 'seed-zone-main',
    name: { en: 'Riyadh, Jeddah, Dammam', ar: 'الرياض وجدة والدمام' },
    cities: ['riyadh', 'jeddah', 'dammam'],
    fee_halalas: 1500,
    free_over_halalas: 15000,
    cod_enabled: true,
    cod_fee_halalas: 1000,
    eta_days_min: 1,
    eta_days_max: 2,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'seed-zone-rest',
    name: { en: 'Rest of the Kingdom', ar: 'بقية مدن المملكة' },
    cities: [],
    fee_halalas: 2500,
    free_over_halalas: 20000,
    cod_enabled: true,
    cod_fee_halalas: 1000,
    eta_days_min: 2,
    eta_days_max: 5,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
];

export const SEED_FAQS: FaqRow[] = [
  {
    id: 'seed-faq-1',
    category: 'general',
    question: {
      en: 'Does the person scanning see my phone number?',
      ar: 'هل يرى من يمسح الملصق رقم هاتفي؟',
    },
    answer: {
      en: 'No. Never. Every message passes through our servers. The person scanning sees only the reasons you allow, and you decide whether to reply.',
      ar: 'لا، أبدًا. تمر كل رسالة عبر خوادمنا. لا يرى الماسح سوى الأسباب التي تسمح بها، وأنت من يقرر الرد.',
    },
    sort_order: 1,
    is_active: true,
  },
  {
    id: 'seed-faq-2',
    category: 'general',
    question: { en: 'Do I need to install an app?', ar: 'هل أحتاج إلى تطبيق؟' },
    answer: {
      en: 'No. The tag opens a normal web page in any phone camera. You receive alerts on WhatsApp or SMS.',
      ar: 'لا. يفتح الملصق صفحة ويب عادية من كاميرا أي هاتف. وتصلك التنبيهات على واتساب أو رسالة نصية.',
    },
    sort_order: 2,
    is_active: true,
  },
  {
    id: 'seed-faq-3',
    category: 'product',
    question: {
      en: 'Will the sticker survive the Saudi summer?',
      ar: 'هل يتحمل الملصق حرارة الصيف؟',
    },
    answer: {
      en: 'Yes. The tags are printed on weatherproof vinyl with a UV laminate, tested for heat and direct sun.',
      ar: 'نعم. تُطبع الملصقات على فينيل مقاوم للعوامل الجوية مع طبقة حماية من الأشعة فوق البنفسجية، ومختبرة للحرارة وأشعة الشمس المباشرة.',
    },
    sort_order: 3,
    is_active: true,
  },
  {
    id: 'seed-faq-4',
    category: 'orders',
    question: { en: 'How long does delivery take?', ar: 'كم تستغرق مدة التوصيل؟' },
    answer: {
      en: 'One to two working days in Riyadh, Jeddah and Dammam, and two to five working days elsewhere in the Kingdom.',
      ar: 'من يوم إلى يومي عمل في الرياض وجدة والدمام، ومن يومين إلى خمسة أيام عمل في بقية مدن المملكة.',
    },
    sort_order: 4,
    is_active: true,
  },
  {
    id: 'seed-faq-5',
    category: 'orders',
    question: { en: 'How can I pay?', ar: 'ما طرق الدفع المتاحة؟' },
    answer: {
      en: 'Cash on delivery today. Card and Mada payment are being added.',
      ar: 'الدفع عند الاستلام حاليًا. وسنضيف الدفع بالبطاقة ومدى قريبًا.',
    },
    sort_order: 5,
    is_active: true,
  },
  {
    id: 'seed-faq-6',
    category: 'privacy',
    question: {
      en: 'Can I stop someone contacting me?',
      ar: 'هل يمكنني منع شخص من التواصل معي؟',
    },
    answer: {
      en: 'Yes. You can block any sender, set quiet hours, or pause a tag completely from your account.',
      ar: 'نعم. يمكنك حظر أي مرسل، أو تحديد أوقات عدم الإزعاج، أو إيقاف الملصق تمامًا من حسابك.',
    },
    sort_order: 6,
    is_active: true,
  },
];
