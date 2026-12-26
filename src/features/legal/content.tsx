import type { ReactNode } from 'react';
import { LegalPlaceholder } from '@/components/layout/page-shell';

/**
 * Legal page skeletons.
 *
 * These set out the sections a Saudi e-commerce site needs and describe,
 * in plain words, what belongs in each. Every fact a lawyer must settle —
 * company identity, retention periods, the governing court — is a visible
 * [placeholder]. Nothing here is a legal promise, and nothing should go
 * live until a qualified lawyer has replaced the marked text.
 */

type Doc = { title: Record<'ar' | 'en', string>; body: (l: 'ar' | 'en') => ReactNode };

const P = ({ children }: { children: ReactNode }) => <LegalPlaceholder>{children}</LegalPlaceholder>;

export const LEGAL: Record<string, Doc> = {
  privacy: {
    title: { ar: 'سياسة الخصوصية', en: 'Privacy policy' },
    body: (l) =>
      l === 'ar' ? (
        <>
          <p>
            توضح هذه السياسة كيف تجمع <P>[اسم الشركة]</P> بياناتك وتستخدمها وتحميها، بما يتوافق
            مع نظام حماية البيانات الشخصية في المملكة العربية السعودية.
          </p>
          <h2>من نحن</h2>
          <p>
            المتحكم في البيانات هو <P>[الاسم النظامي للشركة]</P>، سجل تجاري رقم{' '}
            <P>[رقم السجل]</P>، وعنوانه <P>[العنوان الوطني]</P>. للتواصل بشأن الخصوصية:{' '}
            <P>[بريد مسؤول حماية البيانات]</P>.
          </p>
          <h2>البيانات التي نجمعها</h2>
          <ul>
            <li>بيانات الحساب: الاسم ورقم الجوال والبريد الإلكتروني واللغة المفضلة.</li>
            <li>بيانات الطلب: عنوان التوصيل وتفاصيل الطلب وحالة الدفع.</li>
            <li>
              بيانات الملصق: نوع المركبة أو الغرض وما تختار إظهاره للماسح. لا نعرض رقم هاتفك
              لأي شخص يمسح الملصق.
            </li>
            <li>
              بيانات المسح: وقت المسح ومعرّف مجهول للزائر يتغير يوميًا. لا نحتفظ بعنوان IP
              الخاص بالماسح.
            </li>
          </ul>
          <h2>أساس المعالجة</h2>
          <p>
            نعالج بياناتك لتنفيذ العقد معك، وللامتثال لالتزاماتنا النظامية، ولمصلحتنا المشروعة
            في تشغيل الخدمة وحمايتها من إساءة الاستخدام. التسويق يتم بموافقتك وحدها.
          </p>
          <h2>مدة الاحتفاظ</h2>
          <p>
            نحتفظ ببيانات الطلبات لمدة <P>[عدد السنوات، عادة 10 سنوات للمستندات الضريبية]</P>،
            وبسجلات المسح لمدة <P>[عدد الأيام]</P>، وبمحادثات التواصل لمدة <P>[عدد الأيام]</P>.
          </p>
          <h2>مشاركة البيانات</h2>
          <p>
            نشارك ما يلزم فقط مع: شركة الشحن لتوصيل طلبك، ومزود الرسائل لإيصال التنبيهات، ومزود
            الاستضافة <P>[اسم المزود والدولة]</P>. لا نبيع بياناتك.
          </p>
          <h2>نقل البيانات خارج المملكة</h2>
          <p>
            <P>[يحدد المحامي: هل تُنقل أي بيانات خارج المملكة، وعلى أي أساس نظامي، وما الضمانات.]</P>
          </p>
          <h2>حقوقك</h2>
          <p>
            لك الحق في الاطلاع على بياناتك وتصحيحها وحذفها وسحب موافقتك. أرسل طلبك إلى{' '}
            <P>[بريد الطلبات]</P> وسنرد خلال <P>[المدة النظامية]</P>.
          </p>
          <h2>الشكاوى</h2>
          <p>
            إذا لم تقتنع بردنا، يمكنك التقدم بشكوى إلى الجهة المختصة:{' '}
            <P>[اسم الجهة ورابطها]</P>.
          </p>
        </>
      ) : (
        <>
          <p>
            This policy explains how <P>[company name]</P> collects, uses and protects your
            data, in line with the Personal Data Protection Law of Saudi Arabia.
          </p>
          <h2>Who we are</h2>
          <p>
            The data controller is <P>[registered company name]</P>, commercial registration{' '}
            <P>[CR number]</P>, at <P>[national address]</P>. For privacy matters contact{' '}
            <P>[data protection officer email]</P>.
          </p>
          <h2>What we collect</h2>
          <ul>
            <li>Account data: name, mobile number, email and preferred language.</li>
            <li>Order data: delivery address, order contents and payment status.</li>
            <li>
              Tag data: the type of vehicle or item and whatever you choose to show a scanner.
              We never show your phone number to anyone who scans your tag.
            </li>
            <li>
              Scan data: the time of the scan and a pseudonymous visitor identifier that
              changes daily. We do not keep the scanner&rsquo;s IP address.
            </li>
          </ul>
          <h2>Why we process it</h2>
          <p>
            To perform our contract with you, to meet our legal obligations, and for our
            legitimate interest in running the service and protecting it from misuse.
            Marketing happens only with your consent.
          </p>
          <h2>How long we keep it</h2>
          <p>
            Order data for <P>[number of years, usually 10 for tax records]</P>, scan records
            for <P>[number of days]</P>, and contact conversations for <P>[number of days]</P>.
          </p>
          <h2>Who we share it with</h2>
          <p>
            Only what is necessary, with: the courier delivering your order, the messaging
            provider sending your alerts, and our hosting provider{' '}
            <P>[provider name and country]</P>. We do not sell your data.
          </p>
          <h2>Transfers outside the Kingdom</h2>
          <p>
            <P>
              [For the lawyer: state whether any data leaves the Kingdom, the legal basis, and
              the safeguards in place.]
            </P>
          </p>
          <h2>Your rights</h2>
          <p>
            You may access, correct or delete your data, and withdraw consent. Write to{' '}
            <P>[requests email]</P> and we will respond within <P>[statutory period]</P>.
          </p>
          <h2>Complaints</h2>
          <p>
            If our answer does not satisfy you, you may complain to the competent authority:{' '}
            <P>[authority name and link]</P>.
          </p>
        </>
      ),
  },

  terms: {
    title: { ar: 'الشروط والأحكام', en: 'Terms and conditions' },
    body: (l) =>
      l === 'ar' ? (
        <>
          <p>
            تحكم هذه الشروط استخدامك لموقع <P>[اسم الشركة]</P> وشراءك منه. باستخدام الموقع فإنك
            توافق عليها.
          </p>
          <h2>الخدمة</h2>
          <p>
            نبيع ملصقات تحمل رمز استجابة سريعة تتيح للآخرين التواصل معك دون معرفة رقم هاتفك.
            الخدمة وسيلة تواصل، وليست خدمة طوارئ ولا بديلًا عن الاتصال بالجهات المختصة.
          </p>
          <h2>الحساب والتفعيل</h2>
          <p>
            أنت مسؤول عن صحة البيانات التي تدخلها وعن حماية رمز التفعيل الخاص بملصقك.
          </p>
          <h2>الأسعار والدفع</h2>
          <p>
            الأسعار بالريال السعودي وشاملة ضريبة القيمة المضافة. طرق الدفع المتاحة معروضة في
            صفحة إتمام الطلب.
          </p>
          <h2>التوصيل</h2>
          <p>
            مدد التوصيل تقديرية. تفاصيل الشحن في صفحة الشحن.
          </p>
          <h2>الاستخدام المقبول</h2>
          <p>
            يُمنع استخدام الخدمة للمضايقة أو التهديد أو انتحال الصفة أو إرسال رسائل تجارية غير
            مرغوبة. نحتفظ بحق إيقاف أي ملصق يُساء استخدامه.
          </p>
          <h2>حدود المسؤولية</h2>
          <p>
            <P>
              [يحررها المحامي: حدود المسؤولية بما يتوافق مع نظام التجارة الإلكترونية ولا يسقط
              حقوق المستهلك النظامية.]
            </P>
          </p>
          <h2>النظام الواجب التطبيق</h2>
          <p>
            تخضع هذه الشروط لأنظمة المملكة العربية السعودية، وتختص{' '}
            <P>[الجهة القضائية المختصة]</P> بالنظر في أي نزاع.
          </p>
          <h2>آخر تحديث</h2>
          <p>
            <P>[التاريخ]</P>
          </p>
        </>
      ) : (
        <>
          <p>
            These terms govern your use of the <P>[company name]</P> website and your purchases
            from it. By using the site you agree to them.
          </p>
          <h2>The service</h2>
          <p>
            We sell QR tags that let other people contact you without learning your phone
            number. The service is a way to make contact; it is not an emergency service and
            not a substitute for calling the authorities.
          </p>
          <h2>Your account and activation</h2>
          <p>
            You are responsible for the accuracy of the details you enter and for keeping your
            tag&rsquo;s activation PIN safe.
          </p>
          <h2>Prices and payment</h2>
          <p>
            Prices are in Saudi riyals and include VAT. The payment methods available are shown
            at checkout.
          </p>
          <h2>Delivery</h2>
          <p>Delivery times are estimates. Full details are on the shipping page.</p>
          <h2>Acceptable use</h2>
          <p>
            The service must not be used to harass, threaten, impersonate, or send unsolicited
            commercial messages. We may suspend any tag that is misused.
          </p>
          <h2>Limits of liability</h2>
          <p>
            <P>
              [For the lawyer: limits of liability consistent with the E-Commerce Law, without
              removing the consumer&rsquo;s statutory rights.]
            </P>
          </p>
          <h2>Governing law</h2>
          <p>
            These terms are governed by the laws of Saudi Arabia, and{' '}
            <P>[competent court]</P> has jurisdiction over any dispute.
          </p>
          <h2>Last updated</h2>
          <p>
            <P>[date]</P>
          </p>
        </>
      ),
  },

  returns: {
    title: { ar: 'الاستبدال والإرجاع', en: 'Returns and exchanges' },
    body: (l) =>
      l === 'ar' ? (
        <>
          <h2>مدة الإرجاع</h2>
          <p>
            يمكنك إرجاع المنتج خلال <P>[عدد الأيام، لا يقل عن 7 أيام نظامًا]</P> من استلامه، إذا
            كان بحالته الأصولية وغير مفعّل.
          </p>
          <h2>ما لا يمكن إرجاعه</h2>
          <p>
            الملصق الذي تم تفعيله أو لصقه، لأن الرمز يرتبط عندها بحسابك ولا يمكن إعادة بيعه.
          </p>
          <h2>المنتج التالف أو الخاطئ</h2>
          <p>
            إذا وصلك منتج تالف أو غير الذي طلبته، نستبدله مجانًا. أبلغنا خلال{' '}
            <P>[عدد الأيام]</P> مع صورة للمنتج.
          </p>
          <h2>كيفية الإرجاع</h2>
          <p>
            تواصل معنا عبر صفحة التواصل مع رقم طلبك، وسنرتب عملية الاستلام.{' '}
            <P>[من يتحمل تكلفة الشحن المرتجع]</P>.
          </p>
          <h2>استرداد المبلغ</h2>
          <p>
            يُعاد المبلغ بنفس وسيلة الدفع خلال <P>[عدد الأيام]</P> من استلامنا للمنتج.
          </p>
        </>
      ) : (
        <>
          <h2>Return window</h2>
          <p>
            You may return a product within <P>[number of days, at least 7 by law]</P> of
            receiving it, provided it is in its original condition and has not been activated.
          </p>
          <h2>What cannot be returned</h2>
          <p>
            A tag that has been activated or stuck down, because its code is then tied to your
            account and cannot be resold.
          </p>
          <h2>Damaged or wrong items</h2>
          <p>
            If your order arrives damaged or is not what you ordered, we replace it free of
            charge. Tell us within <P>[number of days]</P> and send a photo.
          </p>
          <h2>How to return</h2>
          <p>
            Contact us with your order number and we will arrange collection.{' '}
            <P>[who pays return postage]</P>.
          </p>
          <h2>Refunds</h2>
          <p>
            Refunds go back to the original payment method within <P>[number of days]</P> of us
            receiving the item.
          </p>
        </>
      ),
  },

  shipping: {
    title: { ar: 'الشحن والتوصيل', en: 'Shipping and delivery' },
    body: (l) =>
      l === 'ar' ? (
        <>
          <h2>مناطق التوصيل</h2>
          <p>نوصل إلى جميع مدن المملكة العربية السعودية.</p>
          <h2>المدد والرسوم</h2>
          <ul>
            <li>الرياض وجدة والدمام: من يوم إلى يومي عمل.</li>
            <li>بقية مدن المملكة: من يومين إلى خمسة أيام عمل.</li>
            <li>الشحن مجاني للطلبات التي تتجاوز الحد المعروض في صفحة إتمام الطلب.</li>
          </ul>
          <h2>التتبع</h2>
          <p>
            بعد شحن طلبك نرسل لك رقم التتبع. يمكنك أيضًا متابعة الحالة من صفحة تتبع الطلب برقم
            الطلب ورقم جوالك.
          </p>
          <h2>شركة الشحن</h2>
          <p>
            <P>[اسم شركة الشحن المعتمدة]</P>
          </p>
        </>
      ) : (
        <>
          <h2>Where we deliver</h2>
          <p>Everywhere in Saudi Arabia.</p>
          <h2>Times and costs</h2>
          <ul>
            <li>Riyadh, Jeddah and Dammam: one to two working days.</li>
            <li>Elsewhere in the Kingdom: two to five working days.</li>
            <li>Shipping is free over the threshold shown at checkout.</li>
          </ul>
          <h2>Tracking</h2>
          <p>
            We send a tracking number once your order ships. You can also check the status with
            your order number and mobile number on the tracking page.
          </p>
          <h2>Courier</h2>
          <p>
            <P>[name of the chosen courier]</P>
          </p>
        </>
      ),
  },

  complaints: {
    title: { ar: 'الشكاوى', en: 'Complaints' },
    body: (l) =>
      l === 'ar' ? (
        <>
          <p>نأخذ كل شكوى على محمل الجد، ونرد على جميع الشكاوى.</p>
          <h2>كيف تقدم شكوى</h2>
          <p>
            أرسل تفاصيل شكواك عبر صفحة التواصل، أو إلى <P>[بريد الشكاوى]</P>، مع رقم الطلب إن
            وُجد.
          </p>
          <h2>مدة الرد</h2>
          <p>
            نؤكد استلام شكواك خلال <P>[عدد الأيام]</P>، ونقدم ردًا نهائيًا خلال{' '}
            <P>[عدد الأيام]</P>.
          </p>
          <h2>إذا لم تقتنع بردنا</h2>
          <p>
            يمكنك رفع شكواك إلى وزارة التجارة عبر <P>[رابط منصة الشكاوى]</P>، أو إلى الجهة
            المختصة بحماية البيانات إن كانت الشكوى تتعلق بخصوصيتك.
          </p>
        </>
      ) : (
        <>
          <p>We take every complaint seriously and answer all of them.</p>
          <h2>How to complain</h2>
          <p>
            Send the details through the contact page, or to <P>[complaints email]</P>, with
            your order number if you have one.
          </p>
          <h2>How quickly we respond</h2>
          <p>
            We acknowledge within <P>[number of days]</P> and give a final answer within{' '}
            <P>[number of days]</P>.
          </p>
          <h2>If you are not satisfied</h2>
          <p>
            You may escalate to the Ministry of Commerce at <P>[complaints portal link]</P>, or
            to the data protection authority if your complaint concerns your privacy.
          </p>
        </>
      ),
  },
};
