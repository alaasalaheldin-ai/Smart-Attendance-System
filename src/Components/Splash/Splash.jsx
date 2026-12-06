import { useEffect, useRef, useState } from 'react'
import crest from '../../assets/crest.png'
import './Splash.css'

/* مدة امتلاء الشريط الدهبي، وبعدها وقفة قصيرة ثم اختفاء شاشة البداية */
const FILL_MS = 4000
const HOLD_MS = 180
const FADE_MS = 520

const DESIGN_W = 1280
const DESIGN_H = 800

export default function Splash({ onDone }) {
  const [scale, setScale] = useState(1)
  const [progress, setProgress] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const doneRef = useRef(false)
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  /* نكبّر التصميم بنفس نسبه على أي حجم نافذة */
  useEffect(() => {
    const fit = () =>
      setScale(Math.max(window.innerWidth / DESIGN_W, window.innerHeight / DESIGN_H))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  /* الشريط يبدأ فاضي (شفاف) ويمتلي دهبي من الشمال لليمين */
  useEffect(() => {
    let raf = 0
    const timers = []
    const start = performance.now()

    const tick = (now) => {
      const t = Math.min(1, (now - start) / FILL_MS)
      setProgress(1 - Math.pow(1 - t, 3))
      if (t < 1) {
        raf = requestAnimationFrame(tick)
        return
      }
      timers.push(setTimeout(() => setLeaving(true), HOLD_MS))
      timers.push(
        setTimeout(() => {
          if (!doneRef.current) {
            doneRef.current = true
            onDoneRef.current?.()
          }
        }, HOLD_MS + FADE_MS),
      )
    }

    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
    }
  }, [])

  return (
    <div
      className={'splash' + (leaving ? ' splash--leaving' : '')}
      style={{ '--s': scale }}
      role="status"
      aria-live="polite"
      aria-label="جارٍ تحميل النظام"
    >
      <div className="splash-stage">
        <svg
          className="splash-bg"
          viewBox="0 0 1280 800"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
      <defs>
      <linearGradient id="navyWing" x1="0.2" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1b3557"/><stop offset="1" stopColor="#14284b"/></linearGradient>
      <linearGradient id="navyMain" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#1b3557"/><stop offset="0.45" stopColor="#14284b"/><stop offset="1" stopColor="#0d1c36"/></linearGradient>
      <linearGradient id="goldLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c8962e" stopOpacity="0"/><stop offset="0.18" stopColor="#c8962e" stopOpacity=".6"/><stop offset="0.45" stopColor="#f6ead2"/><stop offset="0.72" stopColor="#c8962e" stopOpacity=".85"/><stop offset="1" stopColor="#c8962e" stopOpacity="0"/></linearGradient>
      <linearGradient id="goldWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c8962e" stopOpacity=".3"/><stop offset="0.45" stopColor="#f6ead2" stopOpacity=".95"/><stop offset="1" stopColor="#c8962e" stopOpacity=".3"/></linearGradient>
      </defs>

      <rect width="1280" height="800" fill="#faf6ee"/>
      <g stroke="#14284b" strokeOpacity=".17" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(-3.3 158.3 314.8)"><text x="116.3" y="288.8" className="bin">0101101</text><text x="116.3" y="314.8" className="bin">1011010</text><text x="116.3" y="340.8" className="bin">0101101</text></g>
      <g transform="rotate(1.9 255.3 380.9)"><text x="213.3" y="391.9" className="code">&lt;/&gt;</text></g>
      <g transform="rotate(-14.9 84.9 421.2)"><path d="M107.4,408.2 L107.4,434.2 L84.9,447.2 L62.3,434.2 L62.3,408.2 L84.9,395.2 Z"/>
      <path d="M98.4,429.0 L84.9,436.8 L71.3,429.0 L71.3,413.4"/>
      <path d="M109.7,428.9 L126.9,434.2"/>
      <path d="M65.7,438.8 L52.4,450.9"/></g>
      <g transform="rotate(-5.8 281.8 275.5)"><g transform="rotate(0 281.7610452300419 275.54531795168435)"><path d="M281.7610452300419,247.54531795168435 C305.5610452300419,271.34531795168436 299.96104523004186,296.54531795168435 281.7610452300419,303.54531795168435"/><path d="M281.7610452300419,247.54531795168435 C257.96104523004186,271.34531795168436 263.5610452300419,296.54531795168435 281.7610452300419,303.54531795168435"/><path d="M281.7610452300419,247.54531795168435 L281.7610452300419,303.54531795168435"/></g></g>
      <circle cx="159.76766746258272" cy="396.9846541254173" r="4.5"/>
      <ellipse cx="159.76766746258272" cy="396.9846541254173" rx="24" ry="8.64" transform="rotate(0 159.76766746258272 396.9846541254173)"/>
      <ellipse cx="159.76766746258272" cy="396.9846541254173" rx="24" ry="8.64" transform="rotate(60 159.76766746258272 396.9846541254173)"/>
      <ellipse cx="159.76766746258272" cy="396.9846541254173" rx="24" ry="8.64" transform="rotate(120 159.76766746258272 396.9846541254173)"/>
      <g transform="rotate(8.0 260.5 441.8)"><circle cx="247.3" cy="448.4" r="5.5"/>
      <circle cx="258.3" cy="430.8" r="4"/>
      <circle cx="272.6" cy="438.5" r="5.5"/>
      <circle cx="264.9" cy="453.9" r="4"/>
      <path d="M247.3,448.4 L258.3,430.8 L272.6,438.5 M258.3,430.8 L264.9,453.9"/></g>
      <g transform="rotate(5.3 68.4 310.8)"><path d="M68.4,266.8 L70.0,267.7 L71.7,268.6 L73.2,269.4 L74.7,270.3 L76.0,271.2 L77.2,272.1 L78.3,273.0 L79.1,273.8 L79.7,274.7 L80.2,275.6 L80.4,276.5 L80.3,277.4 L80.1,278.2 L79.6,279.1 L78.9,280.0 L78.0,280.9 L76.9,281.8 L75.7,282.6 L74.3,283.5 L72.8,284.4 L71.2,285.3 L69.6,286.2 L67.9,287.0 L66.3,287.9 L64.7,288.8 L63.1,289.7 L61.7,290.6 L60.4,291.4 L59.2,292.3 L58.3,293.2 L57.5,294.1 L56.9,295.0 L56.5,295.8 L56.4,296.7 L56.5,297.6 L56.8,298.5 L57.3,299.4 L58.1,300.2 L59.0,301.1 L60.2,302.0 L61.5,302.9 L62.9,303.8 L64.4,304.6 L66.0,305.5 L67.6,306.4 L69.3,307.3 L70.9,308.2 L72.5,309.0 L74.0,309.9 L75.4,310.8 L76.7,311.7 L77.8,312.6 L78.8,313.4 L79.5,314.3 L80.0,315.2 L80.3,316.1 L80.4,317.0 L80.2,317.8 L79.8,318.7 L79.2,319.6 L78.4,320.5 L77.4,321.4 L76.3,322.2 L74.9,323.1 L73.5,324.0 L71.9,324.9 L70.3,325.8 L68.7,326.6 L67.0,327.5 L65.4,328.4 L63.8,329.3 L62.3,330.2 L61.0,331.0 L59.7,331.9 L58.7,332.8 L57.8,333.7 L57.1,334.6 L56.7,335.4 L56.4,336.3 L56.4,337.2 L56.6,338.1 L57.1,339.0 L57.7,339.8 L58.6,340.7 L59.6,341.6 L60.9,342.5 L62.2,343.4 L63.7,344.2 L65.3,345.1 L66.9,346.0 L68.5,346.9 L70.2,347.8 L71.8,348.6 L73.4,349.5 L74.8,350.4 L76.1,351.3 L77.3,352.2 L78.4,353.0 L79.2,353.9 L79.8,354.8"/>
      <path d="M68.4,266.8 L66.7,267.7 L65.1,268.6 L63.5,269.4 L62.1,270.3 L60.7,271.2 L59.5,272.1 L58.5,273.0 L57.7,273.8 L57.0,274.7 L56.6,275.6 L56.4,276.5 L56.4,277.4 L56.7,278.2 L57.2,279.1 L57.9,280.0 L58.8,280.9 L59.8,281.8 L61.1,282.6 L62.5,283.5 L64.0,284.4 L65.5,285.3 L67.2,286.2 L68.8,287.0 L70.5,287.9 L72.1,288.8 L73.6,289.7 L75.1,290.6 L76.4,291.4 L77.5,292.3 L78.5,293.2 L79.3,294.1 L79.9,295.0 L80.2,295.8 L80.4,296.7 L80.3,297.6 L80.0,298.5 L79.4,299.4 L78.7,300.2 L77.7,301.1 L76.6,302.0 L75.3,302.9 L73.9,303.8 L72.4,304.6 L70.8,305.5 L69.1,306.4 L67.5,307.3 L65.8,308.2 L64.2,309.0 L62.7,309.9 L61.3,310.8 L60.1,311.7 L58.9,312.6 L58.0,313.4 L57.3,314.3 L56.8,315.2 L56.5,316.1 L56.4,317.0 L56.5,317.8 L56.9,318.7 L57.5,319.6 L58.3,320.5 L59.3,321.4 L60.5,322.2 L61.8,323.1 L63.3,324.0 L64.8,324.9 L66.4,325.8 L68.1,326.6 L69.7,327.5 L71.4,328.4 L72.9,329.3 L74.4,330.2 L75.8,331.0 L77.0,331.9 L78.1,332.8 L79.0,333.7 L79.6,334.6 L80.1,335.4 L80.3,336.3 L80.4,337.2 L80.1,338.1 L79.7,339.0 L79.0,339.8 L78.2,340.7 L77.1,341.6 L75.9,342.5 L74.6,343.4 L73.1,344.2 L71.5,345.1 L69.9,346.0 L68.2,346.9 L66.6,347.8 L65.0,348.6 L63.4,349.5 L62.0,350.4 L60.6,351.3 L59.4,352.2 L58.4,353.0 L57.6,353.9 L57.0,354.8"/>
      <path d="M78.4,273.1 L58.4,273.1"/>
      <path d="M70.5,285.7 L66.2,285.7"/>
      <path d="M56.7,298.2 L80.1,298.2"/>
      <path d="M75.4,310.8 L61.3,310.8"/>
      <path d="M74.5,323.4 L62.2,323.4"/>
      <path d="M56.5,335.9 L80.3,335.9"/>
      <path d="M71.6,348.5 L65.2,348.5"/></g>
      <text x="939.6" y="331.6" className="math">X , Y &#8730;&#931;</text><text x="939.6" y="363.6" className="math">&#960;</text>
      <g transform="rotate(1.8 898.9 271.6)"><path d="M864.9,271.6 L865.7,271.8 L866.4,272.4 L867.2,273.1 L867.9,273.8 L868.7,274.6 L869.5,275.3 L870.2,275.8 L871.0,276.1 L871.7,276.3 L872.5,276.1 L873.2,275.7 L874.0,275.0 L874.7,274.0 L875.5,272.9 L876.3,271.6 L877.0,270.1 L877.8,268.7 L878.5,267.3 L879.3,266.0 L880.0,264.9 L880.8,264.1 L881.5,263.6 L882.3,263.4 L883.1,263.6 L883.8,264.2 L884.6,265.1 L885.3,266.4 L886.1,267.9 L886.8,269.7 L887.6,271.6 L888.3,273.5 L889.1,275.4 L889.9,277.1 L890.6,278.7 L891.4,279.9 L892.1,280.8 L892.9,281.3 L893.6,281.3 L894.4,280.9 L895.1,280.1 L895.9,278.9 L896.7,277.4 L897.4,275.6 L898.2,273.6 L898.9,271.6 L899.7,269.5 L900.4,267.5 L901.2,265.7 L901.9,264.2 L902.7,263.0 L903.5,262.2 L904.2,261.8 L905.0,261.8 L905.7,262.3 L906.5,263.2 L907.2,264.5 L908.0,266.0 L908.7,267.7 L909.5,269.6 L910.3,271.6 L911.0,273.4 L911.8,275.2 L912.5,276.7 L913.3,278.0 L914.0,278.9 L914.8,279.5 L915.5,279.7 L916.3,279.6 L917.1,279.0 L917.8,278.2 L918.6,277.1 L919.3,275.8 L920.1,274.4 L920.8,273.0 L921.6,271.6 L922.3,270.2 L923.1,269.1 L923.9,268.1 L924.6,267.4 L925.4,267.0 L926.1,266.9 L926.9,267.0 L927.6,267.3 L928.4,267.9 L929.1,268.5 L929.9,269.3 L930.7,270.0 L931.4,270.7 L932.2,271.3 L932.9,271.6"/></g>
      <g transform="rotate(-15.8 893.2 372.0)"><path d="M893.1838910004988,349.9772951187399 L909.6838910004988,364.2772951187399 L905.2838910004988,393.9772951187399 L881.0838910004987,393.9772951187399 L876.6838910004988,364.2772951187399 Z"/><path d="M893.1838910004988,349.9772951187399 L893.1838910004988,393.9772951187399"/></g>
      <g transform="rotate(-13.9 1071.6 266.6)"><path d="M1047.6474676439636,290.62037321376624 L1047.6474676439636,242.62037321376624 M1047.6474676439636,290.62037321376624 L1095.6474676439636,290.62037321376624"/><path d="M1047.6474676439636,272.62037321376624 L1059.6474676439636,264.22037321376627 L1071.6474676439636,269.0203732137662 L1083.6474676439636,253.42037321376625 L1095.6474676439636,259.42037321376625"/></g>
      <g transform="rotate(-13.6 986.9 264.1)"><path d="M979.9271340648029,242.10734294708607 L979.9271340648029,257.06734294708605 L969.7671340648029,281.7073429470861 Q986.9271340648029,287.86734294708606 1004.0871340648029,281.7073429470861 L993.9271340648029,257.06734294708605 L993.9271340648029,242.10734294708607"/><path d="M979.9271340648029,242.10734294708607 L993.9271340648029,242.10734294708607"/><path d="M977.2471340648029,273.3473429470861 L996.6071340648028,273.3473429470861"/></g>
      </g>
      <path d="M1280,-40 L1280,430 C1206,394 1146,300 1102,182 C1072,102 1038,30 998,-40 Z" fill="url(#navyWing)"/>
      <path d="M1280,-40 L1280,430 C1206,394 1146,300 1102,182 C1072,102 1038,30 998,-40" fill="none" stroke="url(#goldWing)" strokeWidth="2"/>
      <path d="M-20,600 C240,535 470,485 720,452 C930,424 1110,406 1300,388 L1300,820 L-20,820 Z" fill="url(#navyMain)"/>
      <path d="M-20,600 C240,535 470,485 720,452 C930,424 1110,406 1300,388" fill="none" stroke="url(#goldLine)" strokeWidth="2.6"/>

      <g stroke="#f6ead2" strokeOpacity=".22" fill="none" strokeWidth="1.2">
      <path d="M58,752 L200,752 L240,712 L336,712"/>
      </g>
      <g fill="#f6ead2" fillOpacity=".5"><circle cx="336" cy="712" r="2.2"/><circle cx="58" cy="752" r="2"/></g>


      <text x="58" y="660" className="bin2">0101101</text>
      <text x="58" y="688" className="bin2">1011010</text>
      <text x="58" y="716" className="bin2">0101101</text>
      <text x="196" y="700" className="code2">&lt;/&gt;</text>


      <g transform="translate(1074,506)" stroke="#f6ead2" strokeOpacity=".62" fill="none" strokeWidth="2">
      <rect x="0" y="0" width="120" height="76" rx="10"/>
      <rect x="12" y="14" width="26" height="18" rx="3" strokeOpacity=".5"/>
      <path d="M12,52 L44,52" strokeOpacity=".5"/>
      <g transform="translate(74,20)" strokeOpacity=".62" strokeWidth="1.8">
      <rect x="0" y="0" width="34" height="34" rx="2"/>
      <rect x="4" y="4" width="10" height="10" rx="1"/><rect x="20" y="4" width="10" height="10" rx="1"/>
      <rect x="4" y="20" width="10" height="10" rx="1"/>
      <path d="M20,20 L24,20 L24,24 L20,24 Z M27,20 L30,20 M27,24 L30,24 M20,27 L24,27 M27,27 L30,30"/>
      </g>
      <g transform="translate(-16,38)" strokeOpacity=".6"><path d="M-13,-15 A22,22 0 0 1 -13,15"/><path d="M-24,-23 A35,35 0 0 1 -24,23" strokeOpacity=".36"/></g>
      </g>
        </svg>

        <img className="splash-mark" src={crest} alt="" draggable="false" />
        <div className="splash-ar">كلية العلوم</div>
        <div className="splash-en">FACULTY OF SCIENCE</div>
        <div className="splash-title">Smart Card Attendance</div>
        <div className="splash-rule" />
        <div className="splash-sub">نظام الحضور بالكارت الذكي</div>

        <div className="splash-bar" aria-hidden="true">
          <i style={{ width: (progress * 100).toFixed(2) + '%' }} />
        </div>
      </div>
    </div>
  )
}
