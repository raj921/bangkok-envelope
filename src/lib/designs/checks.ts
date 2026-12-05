import type { Envelope, EnvelopeInput } from '../envelope'
import { BUILDING_TYPES, ZONES } from '../rules'
import { planCap } from '../envelope/gfa'
import type { Frame } from './frame'
import type { Bilingual, Check, Design } from './types'

const m2 = (x: number) => `${Math.round(x).toLocaleString('en-US')} m²`
const ENVELOPE_CLAUSE = 'MR55 cl.41/44/50, BMA 2544 cl.50/54/55, MR33 cl.4'

type Facts = Omit<Design, 'checks' | 'name'>

export function checksFor(d: Facts, env: Envelope, input: EnvelopeInput, f: Frame, blocker?: Bilingual): Check[] {
  const land = env.landM2
  const far = ZONES[input.zone].far
  const W = input.roadWidth
  const openNeed = Math.max(ZONES[input.zone].osr * d.gfaM2, BUILDING_TYPES[input.buildingType].minOpenSpace * land)
  const out = d.floors.filter((x) => !x.inside)
  const openOk = d.openSpaceM2 >= openNeed
  const plantOk = d.plantableM2 >= openNeed / 2
  // FAR × land, lowered by the office road-width tiers where they apply (BMA56 cl.15–17).
  const cap = planCap(input.zone, input.buildingType, W, land).capM2
  const roadTier = cap < far * land
  const isA = d.id === 'A'

  const blockers = [
    W < 10 && { en: `the road is ${W} m wide, a high-rise needs at least 10 m`, th: `ถนนกว้าง ${W} ม. แต่อาคารสูงต้องอยู่ติดถนนกว้างอย่างน้อย 10 ม.` },
    f.roadEdgeM < 12 && { en: `the plot has ${f.roadEdgeM.toFixed(1)} m of road frontage, a high-rise needs 12 m`, th: `ที่ดินติดถนนยาว ${f.roadEdgeM.toFixed(1)} ม. แต่อาคารสูงต้องติดถนนอย่างน้อย 12 ม.` },
  ].filter((x) => !!x)
  const lowOk = d.heightM < 23 && d.gfaM2 < 10_000
  const capA = W >= 18 ? 10 * land : Math.min(10 * land, 30_000)

  return [
    {
      id: 'far',
      label: { en: 'Floor area ratio (FAR)', th: 'อัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดิน (FAR)' },
      actual: `${m2(d.gfaM2)} (FAR ${(d.gfaM2 / land).toFixed(2)}, uses ${Math.round((100 * d.gfaM2) / cap)}% of allowed)`,
      required: roadTier ? `≤ ${m2(cap)} (${BUILDING_TYPES[input.buildingType].label.toLowerCase()} on a ${W} m road)` : `≤ ${m2(cap)} (FAR ${far} × ${m2(land)})`,
      pass: d.gfaM2 <= cap + 0.5,
      clause: 'BMA56 cl.15–17',
      why: d.gfaM2 <= cap + 0.5
        ? { en: 'All floors together stay within the floor area the zone allows on this land.', th: 'พื้นที่ทุกชั้นรวมกันไม่เกินที่ผังเมืองอนุญาตสำหรับที่ดินแปลงนี้' }
        : roadTier
          ? { en: `On a ${W} m road this zone limits ${BUILDING_TYPES[input.buildingType].label.toLowerCase()} floor area to ${m2(cap)}; remove floors or find a wider road.`, th: `ถนนกว้าง ${W} ม. ผังเมืองจำกัดพื้นที่อาคารประเภทนี้ไว้ที่ ${m2(cap)} ต้องลดชั้นหรือหาที่ดินติดถนนที่กว้างกว่า` }
          : { en: 'The floors add up to more than the zone allows; remove floors until the total fits.', th: 'พื้นที่ทุกชั้นรวมกันเกินที่ผังเมืองอนุญาต ต้องลดจำนวนชั้นลงจนไม่เกินเกณฑ์' },
    },
    {
      id: 'envelope',
      label: { en: 'Setbacks and height', th: 'ระยะร่นและความสูง' },
      actual: !d.floors.length ? (blocker ? 'plot too narrow for a tower' : 'no floors') : out.length ? `${out.length} of ${d.floors.length} floors outside, from ${out[0].base} m up` : `all ${d.floors.length} floors inside`,
      required: 'every floor inside the setbacks and the height plane',
      pass: d.floors.length > 0 && out.length === 0,
      clause: ENVELOPE_CLAUSE,
      why: !d.floors.length
        ? blocker ?? { en: 'After the required setbacks there is no room left to build; this plot needs a bigger or wider site.', th: 'เมื่อเว้นระยะร่นตามกฎหมายแล้วไม่เหลือพื้นที่ก่อสร้าง ต้องใช้ที่ดินที่ใหญ่หรือกว้างกว่านี้' }
        : out.length
          ? { en: `Floors from ${out[0].base} m up cross the setback or the sloping height limit measured from the road; cut those floors or step them back from the road.`, th: `ชั้นตั้งแต่ความสูง ${out[0].base} ม. ขึ้นไปล้ำระยะร่นหรือเส้นจำกัดความสูงที่วัดจากถนน ต้องตัดชั้นเหล่านั้นออกหรือถอยร่นให้ห่างถนนมากขึ้น` }
          : { en: 'Every floor keeps the required distance from the boundaries and stays under the height limit set by the road width.', th: 'ทุกชั้นเว้นระยะห่างจากเขตที่ดินครบ และไม่สูงเกินเส้นจำกัดความสูงตามความกว้างถนน' },
    },
    isA
      ? {
          id: 'class',
          label: { en: 'High-rise road access', th: 'ถนนเข้าออกสำหรับอาคารสูง' },
          actual: `road ${W} m, frontage ${f.roadEdgeM.toFixed(1)} m`,
          required: 'road ≥ 10 m and frontage ≥ 12 m',
          pass: blockers.length === 0,
          clause: 'MR33 cl.2',
          why: blockers.length
            ? { en: `Not allowed as a high-rise: ${blockers.map((b) => b.en).join('; ')} (MR33 cl.2). Use the mid-rise design or a plot on a wider road.`, th: `สร้างเป็นอาคารสูงไม่ได้ เพราะ${blockers.map((b) => b.th).join(' และ')} (กฎกระทรวงฉบับที่ 33 ข้อ 2) ให้ใช้แบบอาคารไม่เกิน 23 ม. หรือหาที่ดินติดถนนที่กว้างกว่า` }
            : { en: 'The road is wide enough and the plot touches it for long enough for fire trucks to reach a high-rise.', th: 'ถนนกว้างพอและที่ดินติดถนนยาวพอให้รถดับเพลิงเข้าถึงอาคารสูงได้' },
        }
      : {
          id: 'class',
          label: { en: 'Stays below high-rise', th: 'ความสูงและขนาดไม่เข้าข่ายอาคารสูง' },
          actual: `roof ${d.heightM} m, ${m2(d.gfaM2)}`,
          required: 'roof < 23 m and < 10,000 m²',
          pass: lowOk,
          clause: 'MR33 cl.1',
          why: lowOk
            ? { en: 'The roof is under 23 m and the floor area under 10,000 m², so the stricter high-rise rules do not apply.', th: 'หลังคาต่ำกว่า 23 ม. และพื้นที่รวมไม่ถึง 10,000 ตร.ม. จึงไม่ต้องใช้เกณฑ์อาคารสูงที่เข้มกว่า' }
            : { en: 'The building counts as high-rise or extra-large; drop floors until the roof is under 23 m and the area under 10,000 m².', th: 'อาคารเข้าข่ายอาคารสูงหรืออาคารขนาดใหญ่พิเศษ ต้องลดชั้นจนหลังคาต่ำกว่า 23 ม. และพื้นที่รวมไม่ถึง 10,000 ตร.ม.' },
        },
    {
      id: 'openSpace',
      label: { en: 'Open space', th: 'ที่ว่าง' },
      actual: m2(d.openSpaceM2),
      required: `≥ ${m2(openNeed)}`,
      pass: openOk,
      clause: 'BMA56 cl.15–17, BMA 2544 cl.52',
      why: openOk
        ? { en: 'Enough of the land is left uncovered, open to the sky.', th: 'มีที่ดินเหลือเป็นที่ว่างไม่มีหลังคาคลุมเพียงพอ' }
        : { en: 'The building covers too much ground; shrink the ground floor so more land stays open to the sky.', th: 'อาคารคลุมพื้นที่ดินมากเกินไป ต้องลดขนาดชั้นล่างให้เหลือที่ว่างกลางแจ้งมากขึ้น' },
    },
    {
      id: 'permeable',
      label: { en: 'Planted ground', th: 'พื้นที่ซึมน้ำ (ปลูกต้นไม้)' },
      actual: isA ? `${m2(d.plantableM2)} outside the fire road` : `${m2(d.plantableM2)} open`,
      required: `≥ ${m2(openNeed / 2)} planted (half the open space)`,
      pass: plantOk,
      clause: isA ? 'BMA56 cl.15–17, MR33 cl.3' : 'BMA56 cl.15–17',
      why: plantOk
        ? { en: `There is room to plant the required ${m2(openNeed / 2)}; keep at least that much as soil and greenery, not paving.`, th: `มีที่พอปลูกต้นไม้ ${m2(openNeed / 2)} ตามเกณฑ์ ต้องเว้นส่วนนี้เป็นดินและต้นไม้ ห้ามปูพื้นแข็ง` }
        : isA
          ? { en: 'A high-rise needs a 6 m paved fire road all round, which cannot be planted; shrink the podium to free ground beyond it.', th: 'อาคารสูงต้องมีถนนดับเพลิงกว้าง 6 ม. โดยรอบซึ่งปลูกต้นไม้ไม่ได้ ต้องลดขนาดโพเดียมให้เหลือพื้นที่ปลูกนอกถนนดับเพลิง' }
          : { en: 'Not enough open land to plant half the required open space; free up more ground first.', th: 'ที่ว่างไม่พอให้ปลูกต้นไม้ครึ่งหนึ่งของที่ว่างที่กำหนด ต้องเพิ่มที่ว่างก่อน' },
    },
    isA
      ? {
          id: 'areaCap',
          label: { en: 'High-rise floor area cap', th: 'พื้นที่อาคารรวมสูงสุดของอาคารสูง' },
          actual: m2(d.gfaM2),
          required: `≤ ${m2(capA)}`,
          pass: d.gfaM2 <= capA,
          clause: W >= 18 ? 'MR33 cl.5' : 'MR33 cl.5, cl.2',
          why: d.gfaM2 <= capA
            ? { en: 'Total floor area is within 10 × the land and within what the road width allows.', th: 'พื้นที่อาคารรวมไม่เกิน 10 เท่าของที่ดินและไม่เกินที่ความกว้างถนนรองรับ' }
            : { en: 'Too much floor area for a high-rise here; over 30,000 m² needs an 18 m road. Remove floors.', th: 'พื้นที่อาคารรวมมากเกินไปสำหรับอาคารสูงบนที่ดินนี้ ถ้าเกิน 30,000 ตร.ม. ต้องติดถนนกว้าง 18 ม. ให้ลดจำนวนชั้น' },
        }
      : {
          id: 'areaCap',
          label: { en: 'Below extra-large building size', th: 'พื้นที่รวมไม่ถึงอาคารขนาดใหญ่พิเศษ' },
          actual: m2(d.gfaM2),
          required: '< 10,000 m²',
          pass: d.gfaM2 < 10_000,
          clause: 'MR33 cl.1',
          why: d.gfaM2 < 10_000
            ? { en: 'Under 10,000 m², so the extra-large building rules do not apply.', th: 'พื้นที่รวมไม่ถึง 10,000 ตร.ม. จึงไม่เข้าเกณฑ์อาคารขนาดใหญ่พิเศษ' }
            : { en: 'At 10,000 m² or more it becomes an extra-large building; remove floors.', th: 'ตั้งแต่ 10,000 ตร.ม. ขึ้นไปถือเป็นอาคารขนาดใหญ่พิเศษ ต้องลดจำนวนชั้น' },
        },
  ]
}
