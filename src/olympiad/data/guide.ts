import type { TopicId } from '../taxonomy';

// «Томьёоны гарын авлага»: the formulas the olympiad's calculation problems use, topic by topic. Each formula has its
// symbols and units, a short theory, how it comes about or how to use it step by step, one worked example and, for some, a
// common slip. The examples are the site's own, written for this guide (not taken from a paper), and every number in them
// was worked through. Text is in Mongolian and English; formulas use a small markup the guide draws: _{…} for a subscript,
// ^{…} for a superscript (one character needs no braces).

export interface Bi {
  mn: string;
  en: string;
}

export type Line = string | Bi;

export interface GuideSymbol {
  s: string;
  mn: string;
  en: string;
  unit: [string, string];
}

export interface GuideFormula {
  id: string;
  name: Bi;
  formula: Line[];
  symbols: GuideSymbol[];
  theory: Bi;
  steps: { mn: string[]; en: string[] };
  example: { q: Bi; a: { mn: string[]; en: string[] } };
  tip?: Bi;
}

export interface GuideSection {
  id: string;
  topics: TopicId[];
  name: Bi;
  intro: Bi;
  formulas: GuideFormula[];
}

const b = (mn: string, en: string): Bi => ({ mn, en });
const sym = (s: string, mn: string, en: string, uMn = '–', uEn = uMn): GuideSymbol => ({ s, mn, en, unit: [uMn, uEn] });

export const CONSTANTS: { s: string; name: Bi; value: Bi }[] = [
  { s: 'N_A', name: b('Авогадрогийн тогтмол', 'Avogadro constant'), value: b('6.022 × 10^{23} моль^{−1}', '6.022 × 10^{23} mol^{−1}') },
  { s: 'R', name: b('Хийн тогтмол', 'Gas constant'), value: b('8.314 Ж·моль^{−1}·К^{−1} = 0.08206 л·атм·моль^{−1}·К^{−1}', '8.314 J·mol^{−1}·K^{−1} = 0.08206 L·atm·mol^{−1}·K^{−1}') },
  { s: 'F', name: b('Фарадейн тогтмол', 'Faraday constant'), value: b('96 485 Кл·моль^{−1}', '96 485 C·mol^{−1}') },
  { s: 'h', name: b('Планкийн тогтмол', 'Planck constant'), value: b('6.626 × 10^{−34} Ж·с', '6.626 × 10^{−34} J·s') },
  { s: 'c', name: b('Гэрлийн хурд', 'Speed of light'), value: b('2.998 × 10^{8} м·с^{−1}', '2.998 × 10^{8} m·s^{−1}') },
  { s: 'e', name: b('Элементар цэнэг', 'Elementary charge'), value: b('1.602 × 10^{−19} Кл', '1.602 × 10^{−19} C') },
  { s: 'm_e', name: b('Электроны масс', 'Electron mass'), value: b('9.109 × 10^{−31} кг', '9.109 × 10^{−31} kg') },
  { s: 'k_B', name: b('Больцманы тогтмол', 'Boltzmann constant'), value: b('1.381 × 10^{−23} Ж·К^{−1}', '1.381 × 10^{−23} J·K^{−1}') },
  { s: 'R_H', name: b('Ридбергийн тогтмол (H)', 'Rydberg constant (H)'), value: b('1.097 × 10^{7} м^{−1}', '1.097 × 10^{7} m^{−1}') },
  { s: 'u', name: b('Атомын массын нэгж', 'Atomic mass unit'), value: b('1.661 × 10^{−27} кг', '1.661 × 10^{−27} kg') },
  {
    s: 'V_m',
    name: b('Хийн молийн эзлэхүүн', 'Molar volume of a gas'),
    value: b('22.4 л·моль^{−1} (0 °C, 1 атм); 24.0 дм³·моль^{−1} (өрөөний нөхцөл, ≈ 20 °C, 1 атм)', '22.4 L·mol^{−1} (0 °C, 1 atm); 24.0 dm³·mol^{−1} (room conditions, ≈ 20 °C, 1 atm)')
  },
  { s: 'K_w', name: b('Усны ионы үржвэр', 'Ionic product of water'), value: b('1.0 × 10^{−14} (25 °C)', '1.0 × 10^{−14} (25 °C)') },
  { s: 'c(H₂O)', name: b('Усны хувийн дулаан багтаамж', 'Specific heat capacity of water'), value: b('4.18 Ж·г^{−1}·К^{−1}', '4.18 J·g^{−1}·K^{−1}') }
];

export const CONVERSIONS: Bi[] = [
  b('T (К) = t (°C) + 273.15', 'T (K) = t (°C) + 273.15'),
  b('1 атм = 101 325 Па = 101.3 кПа = 760 мм м.у.б. = 1.013 бар', '1 atm = 101 325 Pa = 101.3 kPa = 760 mmHg = 1.013 bar'),
  b('1 л = 1 дм³ = 1000 мл = 1000 см³ = 10^{−3} м³', '1 L = 1 dm³ = 1000 mL = 1000 cm³ = 10^{−3} m³'),
  b('1 эВ = 1.602 × 10^{−19} Ж;  1 эВ нэг бөөмд = 96.49 кЖ·моль^{−1}', '1 eV = 1.602 × 10^{−19} J;  1 eV per particle = 96.49 kJ·mol^{−1}'),
  b('1 кал = 4.184 Ж', '1 cal = 4.184 J'),
  b('1 нм = 10^{−9} м;  1 Å = 10^{−10} м', '1 nm = 10^{−9} m;  1 Å = 10^{−10} m'),
  b('2.303·RT / F = 0.0592 В (25 °C)', '2.303·RT / F = 0.0592 V (25 °C)'),
  b('ln x = 2.303 · lg x', 'ln x = 2.303 · log x')
];

export const ANSWER_TIPS: Bi[] = [
  b('Томьёонд орлуулахын өмнө бүх хэмжигдэхүүнийг нэг системд шилжүүлнэ: Па ба м³, эсвэл атм ба л; температурыг үргэлж кельвинээр.', 'Before substituting, put every quantity in one system: Pa and m³, or atm and L; temperature always in kelvin.'),
  b('Нэгжээр нь «бодож» шалгана: тооцооны эцэст хариуны нэгж өөрөө гарах ёстой.', 'Check with the units: worked through, they must give the answer’s unit by themselves.'),
  b('Завсрын тооцоонд нэмэлт орон хадгалж, эцэст нь өгөгдлийн хамгийн бага чухал оронтой тоогоор тойруулна.', 'Keep extra digits in the middle steps and round at the end, to the fewest significant figures of the data.'),
  b('Хариуны тэмдэг, хэмжээг утгаар нь шалгана: ΔH-ийн тэмдэг, 0-ээс 14-ийн хоорондох pH, 100%-иас бага гарц.', 'Check the answer’s sign and size for sense: the sign of ΔH, a pH between 0 and 14, a yield under 100%.')
];

export const GUIDE: GuideSection[] = [
  {
    id: 'amount',
    topics: ['amount'],
    name: b('Бодисын тоо хэмжээ ба стехиометр', 'Amount of substance and stoichiometry'),
    intro: b(
      'Бараг бүх тооцоот бодлого моль руу шилжүүлэхээс эхэлдэг: масс, эзлэхүүн, бөөмийн тоог моль болгоод урвалын тэгшитгэлийн коэффициентоор харьцуулна.',
      'Almost every calculation starts by turning what is given into moles: mass, volume or number of particles become moles, then the equation’s coefficients compare them.'
    ),
    formulas: [
      {
        id: 'n-mass',
        name: b('Масс ба моль', 'Mass and moles'),
        formula: ['n = m / M'],
        symbols: [
          sym('n', 'бодисын тоо хэмжээ', 'amount of substance', 'моль', 'mol'),
          sym('m', 'масс', 'mass', 'г', 'g'),
          sym('M', 'молийн масс', 'molar mass', 'г/моль', 'g/mol')
        ],
        theory: b(
          'Молийн масс нь 1 моль бодисын масс; тоогоороо харьцангуй молекул (томьёоны) масс M_r-тэй тэнцүү.',
          'The molar mass is the mass of 1 mol of the substance; in number it equals the relative formula mass M_r.'
        ),
        steps: {
          mn: ['Томьёоны атом бүрийн A_r-ийг нэмж M-ийг олно.', 'Массыг граммаар авч M-д хуваана.', 'Хариуг өгөгдлийн нарийвчлалаар (энд 3 чухал орон) бичнэ.'],
          en: ['Add the A_r of every atom in the formula to get M.', 'Take the mass in grams and divide by M.', 'Give the answer to the data’s precision (here 3 significant figures).']
        },
        example: {
          q: b('5.00 г CoO-д хэдэн моль бодис байх вэ? (A_r: Co 58.93, O 16.00)', 'How many moles are there in 5.00 g of CoO? (A_r: Co 58.93, O 16.00)'),
          a: {
            mn: ['M(CoO) = 58.93 + 16.00 = 74.93 г/моль', 'n = 5.00 / 74.93 = 0.0667 моль'],
            en: ['M(CoO) = 58.93 + 16.00 = 74.93 g/mol', 'n = 5.00 / 74.93 = 0.0667 mol']
          }
        },
        tip: b('O₂, N₂, Cl₂, H₂ зэрэг хоёр атомт хийн M-ийг хоёр атомаар тооцохоо бүү мартаарай.', 'Remember that diatomic gases such as O₂, N₂, Cl₂ and H₂ have two atoms in M.')
      },
      {
        id: 'n-particles',
        name: b('Бөөмийн тоо', 'Number of particles'),
        formula: ['N = n · N_A'],
        symbols: [
          sym('N', 'бөөмийн тоо (молекул, атом, ион)', 'number of particles (molecules, atoms, ions)'),
          sym('n', 'бодисын тоо хэмжээ', 'amount of substance', 'моль', 'mol'),
          sym('N_A', 'Авогадрогийн тогтмол, 6.022 × 10^{23}', 'Avogadro constant, 6.022 × 10^{23}', 'моль^{−1}', 'mol^{−1}')
        ],
        theory: b(
          '1 моль нь 6.022 × 10^{23} бөөм агуулна. Аль бөөмийг (молекул, атом, ион, электрон) тоолж буйгаа тодорхой бичнэ.',
          '1 mol holds 6.022 × 10^{23} particles. Say plainly which particles you count: molecules, atoms, ions or electrons.'
        ),
        steps: {
          mn: ['Тоолох бөөмөө сонгоно.', 'Молекулын тоог N = n · N_A-аар олно.', 'Молекул доторх атомыг тоолох бол молекулын тоог тухайн атомын индексээр үржүүлнэ.'],
          en: ['Choose the particles to count.', 'Find the number of molecules from N = n · N_A.', 'To count atoms inside the molecules, multiply by that atom’s subscript.']
        },
        example: {
          q: b('0.250 моль H₂O-д хэдэн молекул, хэдэн устөрөгчийн атом байх вэ?', 'How many molecules and how many hydrogen atoms are there in 0.250 mol of H₂O?'),
          a: {
            mn: ['N(H₂O) = 0.250 × 6.022 × 10^{23} = 1.51 × 10^{23}', 'N(H) = 2 × 1.51 × 10^{23} = 3.01 × 10^{23}'],
            en: ['N(H₂O) = 0.250 × 6.022 × 10^{23} = 1.51 × 10^{23}', 'N(H) = 2 × 1.51 × 10^{23} = 3.01 × 10^{23}']
          }
        }
      },
      {
        id: 'mass-fraction',
        name: b('Элементийн массын хувь', 'Percentage by mass of an element'),
        formula: ['ω(E) = x · A_r(E) / M_r × 100%'],
        symbols: [
          sym('ω', 'массын хувь', 'percentage by mass', '%'),
          sym('x', 'томьёон дахь E-ийн атомын тоо', 'number of E atoms in the formula'),
          sym('A_r', 'харьцангуй атомын масс', 'relative atomic mass'),
          sym('M_r', 'харьцангуй молекул (томьёоны) масс', 'relative formula mass')
        ],
        theory: b('Нэг томьёоны нэгж доторх элементийн массыг нийт массад харьцуулна.', 'It compares the mass of the element in one formula unit with the whole mass.'),
        steps: {
          mn: ['M_r-ийг олно.', 'Элементийн атомын тоог A_r-ээр үржүүлнэ.', 'Харьцааг 100%-иар үржүүлнэ.'],
          en: ['Find M_r.', 'Multiply the number of atoms of the element by its A_r.', 'Multiply the ratio by 100%.']
        },
        example: {
          q: b('Fe₂O₃ дахь төмрийн массын хувийг ол. (A_r: Fe 55.85, O 16.00)', 'Find the percentage by mass of iron in Fe₂O₃. (A_r: Fe 55.85, O 16.00)'),
          a: {
            mn: ['M_r = 2 × 55.85 + 3 × 16.00 = 159.70', 'ω(Fe) = 111.70 / 159.70 × 100% = 69.9%'],
            en: ['M_r = 2 × 55.85 + 3 × 16.00 = 159.70', 'ω(Fe) = 111.70 / 159.70 × 100% = 69.9%']
          }
        }
      },
      {
        id: 'empirical',
        name: b('Эмпирик ба молекул томьёо', 'Empirical and molecular formula'),
        formula: ['x : y : z = ω(A)/A_r(A) : ω(B)/A_r(B) : ω(C)/A_r(C)', b('молекул томьёо = (эмпирик)_k,  k = M / M_{эмп}', 'molecular formula = (empirical)_k,  k = M / M_{emp}')],
        symbols: [
          sym('ω', 'массын хувь (эсвэл масс)', 'percentage by mass (or mass)', '%'),
          sym('A_r', 'харьцангуй атомын масс', 'relative atomic mass'),
          sym('M', 'бодисын молийн масс', 'molar mass of the substance', 'г/моль', 'g/mol'),
          sym('k', 'бүхэл тоо', 'a whole number')
        ],
        theory: b(
          'Массын хувийг A_r-д хуваахад атомуудын молийн харьцаа гарна; хамгийн бага утгад хувааж бүхэл тоонд шилжүүлнэ.',
          'Dividing each percentage by A_r gives the mole ratio of the atoms; dividing by the smallest value turns it into whole numbers.'
        ),
        steps: {
          mn: ['100 г бодис авсан гэж үзвэл хувь нь граммтай тэнцэнэ.', 'Элемент бүрийг A_r-д хуваана.', 'Хамгийн бага утгад хуваана; 1.5 эсвэл 1.33 гарвал 2 эсвэл 3-аар үржүүлнэ.', 'Молийн масс өгөгдсөн бол k-г олж молекул томьёо бичнэ.'],
          en: ['Take 100 g of the substance, so the percentages are grams.', 'Divide each element by its A_r.', 'Divide by the smallest value; if 1.5 or 1.33 appears, multiply by 2 or 3.', 'If the molar mass is given, find k and write the molecular formula.']
        },
        example: {
          q: b('Бодис C 40.0%, H 6.7%, O 53.3%; M = 180 г/моль. Томьёог ол.', 'A substance has C 40.0%, H 6.7%, O 53.3%; M = 180 g/mol. Find its formula.'),
          a: {
            mn: ['C: 40.0 / 12.01 = 3.33;  H: 6.7 / 1.008 = 6.6;  O: 53.3 / 16.00 = 3.33', '3.33-д хуваавал 1 : 2 : 1 → CH₂O (M = 30.0)', 'k = 180 / 30.0 = 6 → C₆H₁₂O₆'],
            en: ['C: 40.0 / 12.01 = 3.33;  H: 6.7 / 1.008 = 6.6;  O: 53.3 / 16.00 = 3.33', 'Dividing by 3.33 gives 1 : 2 : 1 → CH₂O (M = 30.0)', 'k = 180 / 30.0 = 6 → C₆H₁₂O₆']
          }
        }
      },
      {
        id: 'limiting',
        name: b('Хязгаарлагч урвалж', 'Limiting reagent'),
        formula: ['aA + bB → cC', b('хязгаарлагч: n(A)/a ба n(B)/b-ийн бага нь', 'limiting: the smaller of n(A)/a and n(B)/b')],
        symbols: [sym('n', 'урвалж бүрийн бодисын тоо хэмжээ', 'amount of each reagent', 'моль', 'mol'), sym('a, b, c', 'тэгшитгэлийн коэффициент', 'coefficients of the equation')],
        theory: b('Түрүүлж дуусах урвалж бүтээгдэхүүний хэмжээг тогтооно; нөгөө нь илүүдэл үлдэнэ.', 'The reagent that runs out first sets the amount of product; the other is left in excess.'),
        steps: {
          mn: ['Урвалж бүрийн молийг олно.', 'Коэффициентод нь хуваана.', 'Бага гарсныг хязгаарлагч гэж аваад бүтээгдэхүүнийг түүгээр тооцно.', 'Илүүдэл урвалжийн үлдэгдлийг хасаж олно.'],
          en: ['Find the moles of each reagent.', 'Divide each by its coefficient.', 'The smaller one is limiting: work out the product from it.', 'Find what is left of the reagent in excess by subtraction.']
        },
        example: {
          q: b('4.0 г H₂ ба 16.0 г O₂ урвалд оров: 2H₂ + O₂ → 2H₂O. Хэдэн грамм ус үүсэх вэ?', '4.0 g of H₂ and 16.0 g of O₂ react: 2H₂ + O₂ → 2H₂O. What mass of water forms?'),
          a: {
            mn: ['n(H₂) = 4.0 / 2.016 = 1.98 моль → 1.98 / 2 = 0.99', 'n(O₂) = 16.0 / 32.00 = 0.500 моль → 0.500 / 1 = 0.500', 'O₂ хязгаарлагч: n(H₂O) = 2 × 0.500 = 1.00 моль → m = 18.0 г; H₂ 0.98 моль илүүдэл үлдэнэ'],
            en: ['n(H₂) = 4.0 / 2.016 = 1.98 mol → 1.98 / 2 = 0.99', 'n(O₂) = 16.0 / 32.00 = 0.500 mol → 0.500 / 1 = 0.500', 'O₂ is limiting: n(H₂O) = 2 × 0.500 = 1.00 mol → m = 18.0 g; 0.98 mol of H₂ is left over']
          }
        }
      },
      {
        id: 'yield',
        name: b('Гарц ба цэвэршил', 'Yield and purity'),
        formula: [b('η = m_{бодит} / m_{онол} × 100%', 'η = m_{actual} / m_{theoretical} × 100%'), b('цэвэршил = m_{цэвэр} / m_{дээж} × 100%', 'purity = m_{pure} / m_{sample} × 100%')],
        symbols: [
          sym('η', 'гарц', 'yield', '%'),
          sym('m_{бодит}', 'бодитоор авсан масс', 'mass actually obtained', 'г', 'g'),
          sym('m_{онол}', 'тэгшитгэлээр тооцсон масс', 'mass worked out from the equation', 'г', 'g')
        ],
        theory: b('Онолын гарцыг хязгаарлагч урвалжаас тооцно; бодит гарц үргэлж түүнээс бага.', 'The theoretical yield comes from the limiting reagent; the actual yield is always less.'),
        steps: {
          mn: ['Хязгаарлагч урвалжаас онолын массыг олно.', 'Бодит массыг онолын масст хуваана.', 'Цэвэр бус дээжийн цэвэр бодисын массыг эхлээд цэвэршилээр үржүүлж олно.'],
          en: ['Find the theoretical mass from the limiting reagent.', 'Divide the actual mass by the theoretical mass.', 'For an impure sample, first multiply by the purity to get the pure mass.']
        },
        example: {
          q: b('10.0 г CaCO₃-ийг халаахад 5.04 г CaO гарсан. Гарцыг ол. (M: CaCO₃ 100.09, CaO 56.08)', 'Heating 10.0 g of CaCO₃ gave 5.04 g of CaO. Find the yield. (M: CaCO₃ 100.09, CaO 56.08)'),
          a: {
            mn: ['CaCO₃ → CaO + CO₂;  n(CaCO₃) = 10.0 / 100.09 = 0.0999 моль = n(CaO)', 'm_{онол}(CaO) = 0.0999 × 56.08 = 5.60 г', 'η = 5.04 / 5.60 × 100% = 90.0%'],
            en: ['CaCO₃ → CaO + CO₂;  n(CaCO₃) = 10.0 / 100.09 = 0.0999 mol = n(CaO)', 'm_{theoretical}(CaO) = 0.0999 × 56.08 = 5.60 g', 'η = 5.04 / 5.60 × 100% = 90.0%']
          }
        }
      }
    ]
  },
  {
    id: 'gases',
    topics: ['gases'],
    name: b('Хийн хууль', 'Gas laws'),
    intro: b(
      'Идеал хийн тэгшитгэл бусад хийн хуулийг нэгтгэнэ. Температурыг заавал кельвинээр авч, бусад нэгжийг R-ийн нэгжтэй тааруулна.',
      'The ideal gas equation brings the other gas laws together. Always take the temperature in kelvin and match the other units to R’s.'
    ),
    formulas: [
      {
        id: 'ideal-gas',
        name: b('Идеал хийн тэгшитгэл (Менделеев–Клапейрон)', 'Ideal gas equation'),
        formula: ['pV = nRT'],
        symbols: [
          sym('p', 'даралт', 'pressure', 'Па (эсвэл атм)', 'Pa (or atm)'),
          sym('V', 'эзлэхүүн', 'volume', 'м³ (эсвэл л)', 'm³ (or L)'),
          sym('n', 'бодисын тоо хэмжээ', 'amount of substance', 'моль', 'mol'),
          sym('R', '8.314 эсвэл 0.08206', '8.314 or 0.08206', 'Ж·моль^{−1}·К^{−1} эсвэл л·атм·моль^{−1}·К^{−1}', 'J·mol^{−1}·K^{−1} or L·atm·mol^{−1}·K^{−1}'),
          sym('T', 'температур', 'temperature', 'К', 'K')
        ],
        theory: b(
          'Бойль, Шарль, Гей-Люссак, Авогадрогийн хуулийг нэг тэгшитгэлд нэгтгэсэн. Бага даралт, өндөр температурт бодит хий үүнд ойр байдаг.',
          'It joins the laws of Boyle, Charles, Gay-Lussac and Avogadro in one equation. Real gases come close to it at low pressure and high temperature.'
        ),
        steps: {
          mn: ['Нэгжээ сонгоно: Па ба м³ бол R = 8.314; атм ба л бол R = 0.08206.', '°C-ийг К руу шилжүүлнэ: T = t + 273.15.', 'Мэдэгдэхгүйгээ илэрхийлнэ, жишээ нь n = pV / (RT).'],
          en: ['Choose the units: Pa and m³ go with R = 8.314; atm and L with R = 0.08206.', 'Turn °C into K: T = t + 273.15.', 'Make the unknown the subject, for example n = pV / (RT).']
        },
        example: {
          q: b('1.00 атм, 298 К-т 250 мл саванд хэдэн моль хий байх вэ?', 'How many moles of gas are in a 250 mL vessel at 1.00 atm and 298 K?'),
          a: {
            mn: ['V = 0.250 л', 'n = pV / (RT) = (1.00 × 0.250) / (0.08206 × 298) = 1.02 × 10^{−2} моль'],
            en: ['V = 0.250 L', 'n = pV / (RT) = (1.00 × 0.250) / (0.08206 × 298) = 1.02 × 10^{−2} mol']
          }
        },
        tip: b('мл-ийг л руу (÷ 1000), кПа-г Па руу (× 1000) шилжүүлэхээ бүү мартаарай.', 'Do not forget to turn mL into L (÷ 1000) and kPa into Pa (× 1000).')
      },
      {
        id: 'molar-volume',
        name: b('Хийн молийн эзлэхүүн', 'Molar volume of a gas'),
        formula: ['n = V / V_m', 'V_m = RT / p'],
        symbols: [
          sym('V', 'хийн эзлэхүүн', 'volume of the gas', 'л (дм³)', 'L (dm³)'),
          sym('V_m', '22.4 (0 °C, 1 атм); 24.0 (өрөөний нөхцөл)', '22.4 (0 °C, 1 atm); 24.0 (room conditions)', 'л/моль', 'L/mol')
        ],
        theory: b('Ижил нөхцөлд ямар ч хийн 1 моль ижил эзлэхүүн эзэлнэ (Авогадрогийн хууль).', 'Under the same conditions 1 mol of any gas takes up the same volume (Avogadro’s law).'),
        steps: {
          mn: ['Нөхцөлөө шалгана: хэвийн нөхцөл (0 °C, 1 атм) эсвэл өрөөний нөхцөл.', 'Өөр нөхцөлд V_m = RT / p-ээр тооцох эсвэл pV = nRT-г шууд хэрэглэнэ.'],
          en: ['Check the conditions: standard (0 °C, 1 atm) or room conditions.', 'Under other conditions work out V_m = RT / p, or use pV = nRT directly.']
        },
        example: {
          q: b('Хэвийн нөхцөлд 5.60 л CO₂ хэдэн грамм вэ?', 'What is the mass of 5.60 L of CO₂ at 0 °C and 1 atm?'),
          a: {
            mn: ['n = 5.60 / 22.4 = 0.250 моль', 'm = 0.250 × 44.01 = 11.0 г'],
            en: ['n = 5.60 / 22.4 = 0.250 mol', 'm = 0.250 × 44.01 = 11.0 g']
          }
        }
      },
      {
        id: 'density-molar-mass',
        name: b('Нягт ба молийн масс', 'Density and molar mass'),
        formula: ['M = ρRT / p', 'D_B(A) = M(A) / M(B)'],
        symbols: [
          sym('ρ', 'хийн нягт', 'density of the gas', 'г/л', 'g/L'),
          sym('M', 'молийн масс', 'molar mass', 'г/моль', 'g/mol'),
          sym('D_B(A)', 'A хийн B хийгээр харьцангуй нягт', 'density of gas A relative to gas B'),
          sym('M(агаар)', 'агаарын дундаж молийн масс ≈ 29', 'mean molar mass of air ≈ 29', 'г/моль', 'g/mol')
        ],
        theory: b(
          'pV = (m/M)RT-д ρ = m/V гэж орлуулахад гарна. Харьцангуй нягт нь ижил нөхцөлд хоёр хийн молийн массын харьцаа.',
          'It comes from putting ρ = m/V into pV = (m/M)RT. Relative density is the ratio of two gases’ molar masses under the same conditions.'
        ),
        steps: {
          mn: ['ρ-г г/л, p-г атм-аар авбал R = 0.08206.', 'Устөрөгчөөр харьцангуй нягт өгөгдвөл M = 2.016 · D, агаараар бол M = 29 · D.'],
          en: ['With ρ in g/L and p in atm, R = 0.08206.', 'Given the density relative to hydrogen, M = 2.016 · D; relative to air, M = 29 · D.']
        },
        example: {
          q: b('0 °C, 1.00 атм-д хийн нягт 1.25 г/л. Молийн массыг ол.', 'At 0 °C and 1.00 atm a gas has a density of 1.25 g/L. Find its molar mass.'),
          a: {
            mn: ['M = ρRT / p = 1.25 × 0.08206 × 273 / 1.00 = 28.0 г/моль', 'N₂ эсвэл CO байж болно'],
            en: ['M = ρRT / p = 1.25 × 0.08206 × 273 / 1.00 = 28.0 g/mol', 'It could be N₂ or CO']
          }
        }
      },
      {
        id: 'combined-gas',
        name: b('Хийн нэгдсэн хууль', 'Combined gas law'),
        formula: ['p_1V_1 / T_1 = p_2V_2 / T_2'],
        symbols: [sym('1, 2', 'эхний ба дараах төлөв (хийн хэмжээ тогтмол)', 'first and second state (same amount of gas)')],
        theory: b('Хийн хэмжээ өөрчлөгдөхгүй үед pV/T тогтмол.', 'For a fixed amount of gas, pV/T stays the same.'),
        steps: {
          mn: ['Хоёр төлөвийн утгыг хүснэгтэд бичнэ.', 'T-г кельвинээр авна; p ба V-ийн нэгж хоёр талд ижил байхад хангалттай.', 'Мэдэгдэхгүйгээ илэрхийлнэ.'],
          en: ['Write the values of the two states in a table.', 'Take T in kelvin; p and V only need the same units on both sides.', 'Make the unknown the subject.']
        },
        example: {
          q: b('25 °C, 1.00 атм-д 2.00 л хийг 100 °C хүртэл халааж, даралтыг 1.50 атм болгов. Эзлэхүүн?', '2.00 L of gas at 25 °C and 1.00 atm is heated to 100 °C at 1.50 atm. What is its volume?'),
          a: {
            mn: ['V_2 = p_1V_1T_2 / (T_1p_2) = 1.00 × 2.00 × 373 / (298 × 1.50)', 'V_2 = 1.67 л'],
            en: ['V_2 = p_1V_1T_2 / (T_1p_2) = 1.00 × 2.00 × 373 / (298 × 1.50)', 'V_2 = 1.67 L']
          }
        }
      },
      {
        id: 'dalton',
        name: b('Далтоны хууль, хийн холимог', 'Dalton’s law, gas mixtures'),
        formula: [b('p_i = x_i · p_{нийт}', 'p_i = x_i · p_{total}'), b('x_i = n_i / n_{нийт}', 'x_i = n_i / n_{total}'), 'M̄ = Σ x_i · M_i'],
        symbols: [
          sym('p_i', 'хийн хэсгийн даралт', 'partial pressure of a gas', 'атм, Па', 'atm, Pa'),
          sym('x_i', 'молийн хувь (эзлэхүүний хувьтай тэнцүү)', 'mole fraction (equal to the volume fraction)'),
          sym('M̄', 'холимгийн дундаж молийн масс', 'mean molar mass of the mixture', 'г/моль', 'g/mol')
        ],
        theory: b(
          'Холимог дахь хий бүр саваа ганцаараа эзэлсэн мэт даралт үүсгэнэ; хэсгийн даралтуудын нийлбэр нь нийт даралт.',
          'Each gas in a mixture presses as if it filled the vessel alone; the partial pressures add up to the total pressure.'
        ),
        steps: {
          mn: ['Хий бүрийн молийг олж нийлбэрт нь хуваана.', 'Молийн хувийг нийт даралтаар үржүүлж хэсгийн даралтыг олно.', 'Дундаж молийн массыг молийн хувиар жигнэж олно.'],
          en: ['Find each gas’s moles and divide by the total.', 'Multiply the mole fraction by the total pressure to get the partial pressure.', 'Weight the molar masses by the mole fractions to get the mean molar mass.']
        },
        example: {
          q: b('Эзлэхүүнээр 30% CO, 50% CO₂, 20% N₂ холимог 1.00 атм-д байна. p(CO₂) ба M̄?', 'A mixture of 30% CO, 50% CO₂ and 20% N₂ by volume is at 1.00 atm. Find p(CO₂) and M̄.'),
          a: {
            mn: ['p(CO₂) = 0.50 × 1.00 = 0.50 атм', 'M̄ = 0.30 × 28.01 + 0.50 × 44.01 + 0.20 × 28.02 = 36.0 г/моль'],
            en: ['p(CO₂) = 0.50 × 1.00 = 0.50 atm', 'M̄ = 0.30 × 28.01 + 0.50 × 44.01 + 0.20 × 28.02 = 36.0 g/mol']
          }
        }
      }
    ]
  },
  {
    id: 'solutions',
    topics: ['solutions'],
    name: b('Уусмал', 'Solutions'),
    intro: b(
      'Уусмалын тооцоонд «моль = концентраци × эзлэхүүн» гэсэн нэг холбоос гол үүрэгтэй. Эзлэхүүнийг литрээр авна.',
      'One link does most of the work in solution problems: moles = concentration × volume. Take the volume in litres.'
    ),
    formulas: [
      {
        id: 'molarity',
        name: b('Молийн концентраци', 'Molar concentration'),
        formula: ['c = n / V'],
        symbols: [
          sym('c', 'молийн концентраци', 'molar concentration', 'моль/л (М)', 'mol/L (M)'),
          sym('n', 'ууссан бодисын тоо хэмжээ', 'amount of solute', 'моль', 'mol'),
          sym('V', 'уусмалын эзлэхүүн', 'volume of the solution', 'л', 'L')
        ],
        theory: b('1 литр уусмалд агуулагдах ууссан бодисын моль. Уусгагчийн биш, уусмалын эзлэхүүн.', 'The moles of solute in 1 litre of solution: the volume of the solution, not of the solvent.'),
        steps: {
          mn: ['Ууссан бодисын молийг n = m / M-ээр олно.', 'мл-ийг л болгоно.', 'Хуваана.'],
          en: ['Find the moles of solute from n = m / M.', 'Turn mL into L.', 'Divide.']
        },
        example: {
          q: b('4.00 г NaOH-ийг уусгаж 250 мл уусмал бэлтгэв. c?', '4.00 g of NaOH is dissolved to make 250 mL of solution. Find c.'),
          a: {
            mn: ['n = 4.00 / 40.00 = 0.100 моль', 'c = 0.100 / 0.250 = 0.400 моль/л'],
            en: ['n = 4.00 / 40.00 = 0.100 mol', 'c = 0.100 / 0.250 = 0.400 mol/L']
          }
        }
      },
      {
        id: 'dilution',
        name: b('Шингэлэлт ба холих', 'Dilution and mixing'),
        formula: ['c_1V_1 = c_2V_2', b('c_{холимог} = (c_1V_1 + c_2V_2) / (V_1 + V_2)', 'c_{mixture} = (c_1V_1 + c_2V_2) / (V_1 + V_2)')],
        symbols: [sym('c_1, V_1', 'эхний уусмал', 'the first solution'), sym('c_2, V_2', 'шингэлсэн (эсвэл хоёр дахь) уусмал', 'the diluted (or second) solution')],
        theory: b(
          'Шингэлэхэд ууссан бодисын моль өөрчлөгдөхгүй. Нэг бодисын хоёр уусмалыг холиход моль нь нийлж, эзлэхүүн нь ойролцоогоор нийлнэ.',
          'Diluting does not change the moles of solute. Mixing two solutions of the same substance adds the moles and, nearly, the volumes.'
        ),
        steps: {
          mn: ['Эхний ба эцсийн төлөвийг ялгаж бичнэ.', 'Эзлэхүүний нэгжийг хоёр талд ижил авна (мл ба мл болно).'],
          en: ['Write the first and the final state apart.', 'Use the same volume unit on both sides (mL with mL is fine).']
        },
        example: {
          q: b('2.00 М HCl-ийн 25.0 мл-ийг 500 мл болтол шингэлэв. c?', '25.0 mL of 2.00 M HCl is diluted to 500 mL. Find c.'),
          a: {
            mn: ['c_2 = c_1V_1 / V_2 = 2.00 × 25.0 / 500', 'c_2 = 0.100 моль/л'],
            en: ['c_2 = c_1V_1 / V_2 = 2.00 × 25.0 / 500', 'c_2 = 0.100 mol/L']
          }
        }
      },
      {
        id: 'percent-to-molar',
        name: b('Массын хувиас молийн концентраци', 'From percentage by mass to molar concentration'),
        formula: ['c = 1000 · ρ · ω / M'],
        symbols: [
          sym('ρ', 'уусмалын нягт', 'density of the solution', 'г/мл', 'g/mL'),
          sym('ω', 'массын хувь, бутархайгаар', 'mass fraction, as a decimal'),
          sym('M', 'ууссан бодисын молийн масс', 'molar mass of the solute', 'г/моль', 'g/mol')
        ],
        theory: b('1 л уусмалын масс 1000ρ г; үүний ω хэсэг нь ууссан бодис.', 'One litre of solution has a mass of 1000ρ g; the fraction ω of it is the solute.'),
        steps: {
          mn: ['1 л уусмал авч массыг нь олно: 1000ρ.', 'Ууссан бодисын масс = 1000ρω.', 'M-д хуваахад 1 л дахь моль, өөрөөр хэлбэл c гарна.'],
          en: ['Take 1 L of solution and find its mass: 1000ρ.', 'Mass of solute = 1000ρω.', 'Dividing by M gives the moles in 1 L, which is c.']
        },
        example: {
          q: b('36.5%-ийн HCl-ийн нягт 1.18 г/мл. c?', '36.5% HCl has a density of 1.18 g/mL. Find c.'),
          a: {
            mn: ['c = 1000 × 1.18 × 0.365 / 36.46', 'c = 11.8 моль/л'],
            en: ['c = 1000 × 1.18 × 0.365 / 36.46', 'c = 11.8 mol/L']
          }
        }
      },
      {
        id: 'titration',
        name: b('Титрлэлт', 'Titration'),
        formula: ['aA + bB → …', 'c_A V_A / a = c_B V_B / b'],
        symbols: [sym('a, b', 'тэгшитгэлийн коэффициент', 'coefficients of the equation'), sym('c, V', 'хоёр уусмалын концентраци ба эзлэхүүн', 'concentration and volume of the two solutions')],
        theory: b('Эквивалент цэгт урвалжууд тэгшитгэлийн харьцаагаар бүрэн урвалд орсон байна.', 'At the equivalence point the reagents have reacted completely, in the ratio of the equation.'),
        steps: {
          mn: ['Урвалын тэгшитгэлийг тэнцүүлнэ.', 'Концентраци нь мэдэгдэх уусмалын молийг n = cV-ээр олно.', 'Коэффициентоор нөгөө бодисын моль руу шилжүүлнэ.', 'Мэдэгдэхгүй уусмалын эзлэхүүнд хуваана.'],
          en: ['Balance the equation.', 'Find the moles in the solution of known concentration: n = cV.', 'Use the coefficients to get the moles of the other substance.', 'Divide by the volume of the unknown solution.']
        },
        example: {
          q: b('H₂SO₄-ийн 20.0 мл-ийг 0.100 М NaOH-ийн 25.0 мл саармагжуулав. c(H₂SO₄)?', '20.0 mL of H₂SO₄ is neutralised by 25.0 mL of 0.100 M NaOH. Find c(H₂SO₄).'),
          a: {
            mn: ['H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O', 'n(NaOH) = 0.100 × 0.0250 = 2.50 × 10^{−3} моль', 'n(H₂SO₄) = 1.25 × 10^{−3} моль → c = 1.25 × 10^{−3} / 0.0200 = 0.0625 моль/л'],
            en: ['H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O', 'n(NaOH) = 0.100 × 0.0250 = 2.50 × 10^{−3} mol', 'n(H₂SO₄) = 1.25 × 10^{−3} mol → c = 1.25 × 10^{−3} / 0.0200 = 0.0625 mol/L']
          }
        }
      },
      {
        id: 'colligative',
        name: b('Хөлдөх цэгийн бууралт, буцлах цэгийн өсөлт', 'Freezing-point depression, boiling-point elevation'),
        formula: ['ΔT_f = i · K_f · b', 'ΔT_b = i · K_b · b', b('b = n_{ууссан} / m_{уусгагч} (кг)', 'b = n_{solute} / m_{solvent} (kg)')],
        symbols: [
          sym('b', 'моляль концентраци', 'molality', 'моль/кг', 'mol/kg'),
          sym('K_f', 'криоскопийн тогтмол, ус 1.86', 'freezing-point constant, water 1.86', 'К·кг/моль', 'K·kg/mol'),
          sym('K_b', 'эбулиоскопийн тогтмол, ус 0.512', 'boiling-point constant, water 0.512', 'К·кг/моль', 'K·kg/mol'),
          sym('i', 'Вант-Гоффын коэффициент (электролит биш 1, NaCl ≈ 2)', 'van ’t Hoff factor (non-electrolyte 1, NaCl ≈ 2)')
        ],
        theory: b(
          'Ууссан бөөм уусгагчийн уурын даралтыг бууруулдаг тул хөлдөх цэг буурч, буцлах цэг өснө. Нөлөө нь бөөмийн тооноос хамаарна, бодисын төрлөөс биш.',
          'Dissolved particles lower the solvent’s vapour pressure, so the freezing point falls and the boiling point rises. The effect depends on the number of particles, not on what they are.'
        ),
        steps: {
          mn: ['Моляль концентрацийг уусгагчийн кг-аар олно.', 'Электролит бол задралын i-г тооцно.', 'ΔT-г олоод уусгагчийн хөлдөх цэгээс хасна (буцлах цэгт нэмнэ).', 'ΔT-ээс M олох бол: M = i · K · m_{ууссан} / (ΔT · m_{уусгагч}).'],
          en: ['Find the molality per kg of solvent.', 'For an electrolyte, count i from how it splits up.', 'Find ΔT and subtract it from the freezing point (add it to the boiling point).', 'To find M from ΔT: M = i · K · m_{solute} / (ΔT · m_{solvent}).']
        },
        example: {
          q: b('9.00 г глюкоз (M = 180.2) 100 г усанд ууссан. Хөлдөх цэг?', '9.00 g of glucose (M = 180.2) is dissolved in 100 g of water. Find the freezing point.'),
          a: {
            mn: ['b = (9.00 / 180.2) / 0.100 = 0.500 моль/кг', 'ΔT_f = 1.86 × 0.500 = 0.93 К → −0.93 °C'],
            en: ['b = (9.00 / 180.2) / 0.100 = 0.500 mol/kg', 'ΔT_f = 1.86 × 0.500 = 0.93 K → −0.93 °C']
          }
        }
      },
      {
        id: 'osmotic',
        name: b('Осмосын даралт', 'Osmotic pressure'),
        formula: ['π = i · c · R · T'],
        symbols: [
          sym('π', 'осмосын даралт', 'osmotic pressure', 'атм (R = 0.08206)', 'atm (R = 0.08206)'),
          sym('c', 'молийн концентраци', 'molar concentration', 'моль/л', 'mol/L'),
          sym('i', 'Вант-Гоффын коэффициент', 'van ’t Hoff factor')
        ],
        theory: b(
          'Хагас нэвчүүлэх мембранаар уусгагч уусмал руу шилжихийг зогсоох даралт. Уураг, полимерийн молийн массыг олоход хэрэглэдэг.',
          'The pressure that stops solvent passing into the solution through a semipermeable membrane. It is used to find the molar mass of proteins and polymers.'
        ),
        steps: {
          mn: ['c-г моль/л, T-г К-ээр авна.', 'Ионы тоо i-г тооцно.', 'π-ээс M олох бол c = π / (iRT), M = m / (cV).'],
          en: ['Take c in mol/L and T in K.', 'Count the ions for i.', 'To find M from π: c = π / (iRT), then M = m / (cV).']
        },
        example: {
          q: b('25 °C-т 0.100 М NaCl уусмалын осмосын даралт? (i ≈ 2)', 'What is the osmotic pressure of 0.100 M NaCl at 25 °C? (i ≈ 2)'),
          a: {
            mn: ['π = 2 × 0.100 × 0.08206 × 298', 'π = 4.89 атм'],
            en: ['π = 2 × 0.100 × 0.08206 × 298', 'π = 4.89 atm']
          }
        }
      }
    ]
  },
  {
    id: 'thermochemistry',
    topics: ['thermochemistry'],
    name: b('Урвалын дулаан ба термодинамик', 'Thermochemistry and thermodynamics'),
    intro: b(
      'Энтальпи (ΔH) дулааныг, энтропи (ΔS) эмх замбараагүй байдлыг, Гиббсийн энерги (ΔG) урвал өөрөө явагдах эсэхийг харуулна. Дулаан ялгаруулбал ΔH < 0.',
      'Enthalpy (ΔH) gives the heat, entropy (ΔS) the disorder, and Gibbs energy (ΔG) whether a reaction goes by itself. When heat is given out, ΔH < 0.'
    ),
    formulas: [
      {
        id: 'calorimetry',
        name: b('Калориметр', 'Calorimetry'),
        formula: ['q = m · c · ΔT', 'ΔH = −q / n'],
        symbols: [
          sym('q', 'дулаан', 'heat', 'Ж', 'J'),
          sym('m', 'уусмалын (усны) масс', 'mass of the solution (water)', 'г', 'g'),
          sym('c', 'хувийн дулаан багтаамж, ус 4.18', 'specific heat capacity, water 4.18', 'Ж·г^{−1}·К^{−1}', 'J·g^{−1}·K^{−1}'),
          sym('ΔT', 'температурын өөрчлөлт', 'temperature change', 'К', 'K'),
          sym('n', 'хязгаарлагч урвалжийн моль', 'moles of the limiting reagent', 'моль', 'mol')
        ],
        theory: b(
          'Урвалын ялгаруулсан дулааныг уусмал шингээж, температур нь өснө. Тиймээс температур өсвөл ΔH сөрөг.',
          'The solution takes up the heat the reaction gives out, and its temperature rises. So a rise in temperature means a negative ΔH.'
        ),
        steps: {
          mn: ['Уусмалын нийт массыг авна (нягт ≈ 1.00 г/мл).', 'q-г олно.', 'Урвалд орсон молийг олж ΔH = −q / n; кЖ/моль руу шилжүүлнэ.'],
          en: ['Take the total mass of the solution (density ≈ 1.00 g/mL).', 'Find q.', 'Find the moles that reacted, then ΔH = −q / n; turn it into kJ/mol.']
        },
        example: {
          q: b('1.00 М HCl-ийн 50.0 мл ба 1.00 М NaOH-ийн 50.0 мл-ийг холиход температур 6.8 К өсөв. Саармагжлын ΔH?', '50.0 mL of 1.00 M HCl and 50.0 mL of 1.00 M NaOH are mixed and the temperature rises by 6.8 K. Find ΔH of neutralisation.'),
          a: {
            mn: ['q = 100 × 4.18 × 6.8 = 2.84 × 10^{3} Ж', 'n(H₂O) = 0.0500 моль', 'ΔH = −2.84 / 0.0500 = −56.8 кЖ/моль'],
            en: ['q = 100 × 4.18 × 6.8 = 2.84 × 10^{3} J', 'n(H₂O) = 0.0500 mol', 'ΔH = −2.84 / 0.0500 = −56.8 kJ/mol']
          }
        }
      },
      {
        id: 'hess-formation',
        name: b('Гессийн хууль: үүсэх энтальпиас', 'Hess’s law from enthalpies of formation'),
        formula: [b('Δ_rH° = Σν·Δ_fH°(бүтээгдэхүүн) − Σν·Δ_fH°(урвалж)', 'Δ_rH° = Σν·Δ_fH°(products) − Σν·Δ_fH°(reactants)')],
        symbols: [
          sym('Δ_fH°', 'стандарт үүсэх энтальпи (энгийн бодисынх 0)', 'standard enthalpy of formation (0 for elements)', 'кЖ/моль', 'kJ/mol'),
          sym('ν', 'тэгшитгэлийн коэффициент', 'coefficient in the equation')
        ],
        theory: b(
          'Энтальпи төлөвийн функц: урвалын дулаан замаас хамаарахгүй, зөвхөн эхний ба эцсийн төлөвөөс хамаарна.',
          'Enthalpy is a state function: the heat of a reaction does not depend on the route, only on the first and final states.'
        ),
        steps: {
          mn: ['Тэгшитгэлийг тэнцүүлж бодисын төлөвийг (хат, ш, х) шалгана.', 'Бүтээгдэхүүний нийлбэрээс урвалжийн нийлбэрийг хасна.', 'Энгийн бодисын (O₂, H₂, Co(хат)) Δ_fH° = 0.'],
          en: ['Balance the equation and check the states (s, l, g).', 'Subtract the reactants’ sum from the products’ sum.', 'Elements (O₂, H₂, Co(s)) have Δ_fH° = 0.']
        },
        example: {
          q: b('CH₄ + 2O₂ → CO₂ + 2H₂O(ш). Δ_fH°: CH₄ −74.8, CO₂ −393.5, H₂O(ш) −285.8 кЖ/моль. Δ_rH°?', 'CH₄ + 2O₂ → CO₂ + 2H₂O(l). Δ_fH°: CH₄ −74.8, CO₂ −393.5, H₂O(l) −285.8 kJ/mol. Find Δ_rH°.'),
          a: {
            mn: ['Δ_rH° = [−393.5 + 2 × (−285.8)] − [−74.8 + 0]', 'Δ_rH° = −890.3 кЖ/моль'],
            en: ['Δ_rH° = [−393.5 + 2 × (−285.8)] − [−74.8 + 0]', 'Δ_rH° = −890.3 kJ/mol']
          }
        },
        tip: b('Тэгшитгэлийг эргүүлбэл ΔH-ийн тэмдэг солигдоно; n-ээр үржүүлбэл ΔH мөн n дахин өснө.', 'Reversing an equation changes the sign of ΔH; multiplying it by n multiplies ΔH by n.')
      },
      {
        id: 'bond-energy',
        name: b('Холбоосын энерги', 'Bond energies'),
        formula: [b('ΔH ≈ ΣE(тасрах холбоо) − ΣE(үүсэх холбоо)', 'ΔH ≈ ΣE(bonds broken) − ΣE(bonds made)')],
        symbols: [sym('E', 'холбоосын дундаж энерги', 'mean bond energy', 'кЖ/моль', 'kJ/mol')],
        theory: b(
          'Холбоо тасрахад энерги шингэж, үүсэхэд ялгарна. Дундаж утга ашигладаг тул хариу ойролцоо; хийн төлөвийн бодист хэрэглэнэ.',
          'Breaking bonds takes in energy and making them gives it out. Mean values make the answer approximate; use it for gases.'
        ),
        steps: {
          mn: ['Бүтцийн томьёо зурж холбоо бүрийг тоолно.', 'Тасрах холбоосын энергийг нэмнэ.', 'Үүсэх холбоосын энергийг хасна.'],
          en: ['Draw the structures and count every bond.', 'Add the energies of the bonds broken.', 'Subtract the energies of the bonds made.']
        },
        example: {
          q: b('H₂ + Cl₂ → 2HCl. E: H–H 436, Cl–Cl 243, H–Cl 432 кЖ/моль. ΔH?', 'H₂ + Cl₂ → 2HCl. E: H–H 436, Cl–Cl 243, H–Cl 432 kJ/mol. Find ΔH.'),
          a: {
            mn: ['ΔH = (436 + 243) − 2 × 432', 'ΔH = −185 кЖ/моль'],
            en: ['ΔH = (436 + 243) − 2 × 432', 'ΔH = −185 kJ/mol']
          }
        }
      },
      {
        id: 'entropy',
        name: b('Энтропийн өөрчлөлт', 'Entropy change'),
        formula: [b('Δ_rS° = Σν·S°(бүтээгдэхүүн) − Σν·S°(урвалж)', 'Δ_rS° = Σν·S°(products) − Σν·S°(reactants)')],
        symbols: [sym('S°', 'стандарт энтропи (энгийн бодисынх 0 биш)', 'standard entropy (not 0 for elements)', 'Ж·моль^{−1}·К^{−1}', 'J·mol^{−1}·K^{−1}')],
        theory: b(
          'Хийн молийн тоо өсөх, хатуу бодис хайлах, уусах, шингэн ууршихад энтропи өснө.',
          'Entropy rises when the moles of gas increase, and when a solid melts or dissolves or a liquid boils.'
        ),
        steps: {
          mn: ['Бүтээгдэхүүний S°-ийн нийлбэрээс урвалжийнхыг хасна.', 'Хийн мол буурвал ΔS сөрөг гарахыг шалгана.', 'ΔG-д орлуулахын өмнө Ж-ийг кЖ руу (÷ 1000) шилжүүлнэ.'],
          en: ['Subtract the reactants’ S° sum from the products’.', 'Check that ΔS is negative when the moles of gas fall.', 'Turn J into kJ (÷ 1000) before using it in ΔG.']
        },
        example: {
          q: b('N₂ + 3H₂ → 2NH₃. S°: N₂ 191.6, H₂ 130.7, NH₃ 192.5 Ж/(моль·К). Δ_rS°?', 'N₂ + 3H₂ → 2NH₃. S°: N₂ 191.6, H₂ 130.7, NH₃ 192.5 J/(mol·K). Find Δ_rS°.'),
          a: {
            mn: ['Δ_rS° = 2 × 192.5 − (191.6 + 3 × 130.7)', 'Δ_rS° = −198.7 Ж·моль^{−1}·К^{−1}'],
            en: ['Δ_rS° = 2 × 192.5 − (191.6 + 3 × 130.7)', 'Δ_rS° = −198.7 J·mol^{−1}·K^{−1}']
          }
        }
      },
      {
        id: 'gibbs',
        name: b('Гиббсийн энерги', 'Gibbs energy'),
        formula: ['ΔG = ΔH − TΔS', b('ΔG = 0 үед:  T = ΔH / ΔS', 'where ΔG = 0:  T = ΔH / ΔS')],
        symbols: [
          sym('ΔG, ΔH', 'Гиббсийн энерги, энтальпийн өөрчлөлт', 'Gibbs energy and enthalpy change', 'кЖ/моль', 'kJ/mol'),
          sym('ΔS', 'энтропийн өөрчлөлт', 'entropy change', 'кЖ·моль^{−1}·К^{−1}', 'kJ·mol^{−1}·K^{−1}'),
          sym('T', 'температур', 'temperature', 'К', 'K')
        ],
        theory: b(
          'ΔG < 0 бол урвал (термодинамикийн хувьд) өөрөө явагдана, ΔG > 0 бол урвуу чиглэл давамгайлна. ΔH ба ΔS-ийн тэмдгээс температурын нөлөө харагдана.',
          'With ΔG < 0 the reaction goes by itself (thermodynamically); with ΔG > 0 the reverse direction wins. The signs of ΔH and ΔS show how temperature matters.'
        ),
        steps: {
          mn: ['ΔS-ийг кЖ руу шилжүүлнэ.', 'Өгөгдсөн T-д ΔG-г олно.', 'Тэмдэг солигдох температурыг T = ΔH / ΔS-ээр олно.'],
          en: ['Turn ΔS into kJ.', 'Find ΔG at the temperature given.', 'Find the temperature where the sign changes from T = ΔH / ΔS.']
        },
        example: {
          q: b('NH₃-ийн нийлэгжилт: ΔH° = −92.2 кЖ/моль, ΔS° = −198.7 Ж/(моль·К). 298 К-т ΔG° ба тэмдэг солигдох T?', 'Ammonia synthesis: ΔH° = −92.2 kJ/mol, ΔS° = −198.7 J/(mol·K). Find ΔG° at 298 K and the T where its sign changes.'),
          a: {
            mn: ['ΔG° = −92.2 − 298 × (−0.1987) = −33.0 кЖ/моль → өөрөө явагдана', 'T = −92.2 / (−0.1987) = 464 К; үүнээс дээш ΔG° > 0'],
            en: ['ΔG° = −92.2 − 298 × (−0.1987) = −33.0 kJ/mol → it goes by itself', 'T = −92.2 / (−0.1987) = 464 K; above it ΔG° > 0']
          }
        }
      }
    ]
  },
  {
    id: 'kinetics',
    topics: ['kinetics'],
    name: b('Урвалын хурд', 'Reaction kinetics'),
    intro: b(
      'Хурдны тэгшитгэлийн эрэмбийг туршилтаас олдог, урвалын тэгшитгэлийн коэффициентоос биш (энгийн үе шатнаас бусад үед).',
      'The orders in a rate equation come from experiment, not from the equation’s coefficients (except for an elementary step).'
    ),
    formulas: [
      {
        id: 'rate-law',
        name: b('Хурдны тэгшитгэл ба эрэмбэ', 'Rate equation and order'),
        formula: ['v = k[A]^m[B]^n', b('k-ийн нэгж: (моль/л)^{1−(m+n)} · с^{−1}', 'units of k: (mol/L)^{1−(m+n)} · s^{−1}')],
        symbols: [
          sym('v', 'урвалын хурд', 'rate of reaction', 'моль·л^{−1}·с^{−1}', 'mol·L^{−1}·s^{−1}'),
          sym('k', 'хурдны тогтмол', 'rate constant'),
          sym('m, n', 'A ба B-ийн эрэмбэ', 'orders in A and B'),
          sym('[A]', 'концентраци', 'concentration', 'моль/л', 'mol/L')
        ],
        theory: b(
          'Эрэмбэ нь концентраци өөрчлөгдөхөд хурд хэрхэн өөрчлөгдөхийг заана: 0-р эрэмбэд хурд хамаарахгүй, 1-р эрэмбэд шууд пропорциональ, 2-р эрэмбэд квадратаар.',
          'The order says how the rate follows a change in concentration: not at all for order 0, in proportion for order 1, with the square for order 2.'
        ),
        steps: {
          mn: ['Нэг урвалжийн концентраци л өөрчлөгдсөн хоёр туршилтыг сонгоно.', 'Хурдны харьцаа = (концентрацийн харьцаа)^{эрэмбэ}.', 'Эрэмбийг олоод аль нэг туршилтаас k-г олно.'],
          en: ['Pick two experiments in which only one reagent’s concentration changes.', 'Rate ratio = (concentration ratio)^{order}.', 'With the orders known, find k from any experiment.']
        },
        example: {
          q: b('[A] 2 дахин өсөхөд хурд 4 дахин, [B] 2 дахин өсөхөд хурд 2 дахин өсөв. Хурдны тэгшитгэл ба k-ийн нэгж?', 'Doubling [A] makes the rate 4 times faster; doubling [B] makes it 2 times faster. Find the rate equation and the units of k.'),
          a: {
            mn: ['2^m = 4 → m = 2;  2^n = 2 → n = 1', 'v = k[A]^2[B], нийт эрэмбэ 3', 'k: л^2·моль^{−2}·с^{−1}'],
            en: ['2^m = 4 → m = 2;  2^n = 2 → n = 1', 'v = k[A]^2[B], overall order 3', 'k: L^2·mol^{−2}·s^{−1}']
          }
        }
      },
      {
        id: 'first-order',
        name: b('1-р эрэмбийн урвал', 'First-order reaction'),
        formula: ['ln[A] = ln[A]_0 − kt', 't_{½} = ln2 / k = 0.693 / k'],
        symbols: [
          sym('[A]_0', 'эхний концентраци', 'starting concentration', 'моль/л', 'mol/L'),
          sym('k', 'хурдны тогтмол', 'rate constant', 'с^{−1}', 's^{−1}'),
          sym('t_{½}', 'хагас задрах хугацаа', 'half-life', 'с', 's')
        ],
        theory: b(
          'Хагас задрах хугацаа концентрациас хамаарахгүй, тогтмол. ln[A]-г t-ийн эсрэг зурахад налуу нь −k шулуун гарна. Радиоидэвхт задрал 1-р эрэмбийнх.',
          'The half-life does not depend on concentration. A plot of ln[A] against t is a straight line of slope −k. Radioactive decay is first order.'
        ),
        steps: {
          mn: ['t_{½} мэдэгдвэл k = 0.693 / t_{½}.', 'Үлдэх хэсэг: [A] / [A]_0 = e^{−kt} = (½)^{t/t½}.', 'Хугацаа олох бол t = ln([A]_0 / [A]) / k.'],
          en: ['Given t_{½}, k = 0.693 / t_{½}.', 'Fraction left: [A] / [A]_0 = e^{−kt} = (½)^{t/t½}.', 'To find the time: t = ln([A]_0 / [A]) / k.']
        },
        example: {
          q: b('k = 2.0 × 10^{−3} с^{−1}. t_{½} ба 600 с-ийн дараа үлдэх хувь?', 'k = 2.0 × 10^{−3} s^{−1}. Find t_{½} and the percentage left after 600 s.'),
          a: {
            mn: ['t_{½} = 0.693 / (2.0 × 10^{−3}) = 347 с', '[A] / [A]_0 = e^{−0.0020 × 600} = e^{−1.2} = 0.30 → 30%'],
            en: ['t_{½} = 0.693 / (2.0 × 10^{−3}) = 347 s', '[A] / [A]_0 = e^{−0.0020 × 600} = e^{−1.2} = 0.30 → 30%']
          }
        }
      },
      {
        id: 'zero-second-order',
        name: b('0 ба 2-р эрэмбийн урвал', 'Zero- and second-order reactions'),
        formula: [b('0-р:  [A] = [A]_0 − kt,   t_{½} = [A]_0 / (2k)', 'zero:  [A] = [A]_0 − kt,   t_{½} = [A]_0 / (2k)'), b('2-р:  1/[A] = 1/[A]_0 + kt,   t_{½} = 1 / (k[A]_0)', 'second:  1/[A] = 1/[A]_0 + kt,   t_{½} = 1 / (k[A]_0)')],
        symbols: [sym('k', '0-р: моль·л^{−1}·с^{−1}; 2-р: л·моль^{−1}·с^{−1}', 'zero: mol·L^{−1}·s^{−1}; second: L·mol^{−1}·s^{−1}')],
        theory: b(
          '0-р эрэмбэд [A]–t, 1-р эрэмбэд ln[A]–t, 2-р эрэмбэд 1/[A]–t шулуун гарна. Аль график шулуун гарахаар эрэмбийг тогтооно.',
          'Order 0 gives a straight line for [A] against t, order 1 for ln[A], order 2 for 1/[A]. Whichever plot is straight shows the order.'
        ),
        steps: {
          mn: ['[A], ln[A], 1/[A]-г t-ийн эсрэг зурж аль нь шулуун болохыг харна.', 'Налуугаас k-г олно (0 ба 1-р эрэмбэд −k, 2-р эрэмбэд +k).', 'Хагас задрах хугацаа концентрациас хэрхэн хамаарахыг шалгана.'],
          en: ['Plot [A], ln[A] and 1/[A] against t and see which is straight.', 'Find k from the slope (−k for orders 0 and 1, +k for order 2).', 'Check how the half-life depends on concentration.']
        },
        example: {
          q: b('2-р эрэмбэ: k = 0.50 л/(моль·с), [A]_0 = 0.20 моль/л. t_{½} ба 30 с-ийн дараах [A]?', 'Second order: k = 0.50 L/(mol·s), [A]_0 = 0.20 mol/L. Find t_{½} and [A] after 30 s.'),
          a: {
            mn: ['t_{½} = 1 / (0.50 × 0.20) = 10 с', '1/[A] = 1/0.20 + 0.50 × 30 = 20 → [A] = 0.050 моль/л'],
            en: ['t_{½} = 1 / (0.50 × 0.20) = 10 s', '1/[A] = 1/0.20 + 0.50 × 30 = 20 → [A] = 0.050 mol/L']
          }
        }
      },
      {
        id: 'arrhenius',
        name: b('Аррениусын тэгшитгэл', 'Arrhenius equation'),
        formula: ['k = A · e^{−E_a/RT}', 'ln(k_2/k_1) = (E_a/R)(1/T_1 − 1/T_2)'],
        symbols: [
          sym('E_a', 'идэвхжлийн энерги', 'activation energy', 'Ж/моль', 'J/mol'),
          sym('A', 'давтамжийн хүчин зүйл (k-ийн нэгжтэй)', 'pre-exponential factor (units of k)'),
          sym('R', '8.314', '8.314', 'Ж·моль^{−1}·К^{−1}', 'J·mol^{−1}·K^{−1}'),
          sym('T', 'температур', 'temperature', 'К', 'K')
        ],
        theory: b(
          'Температур өсөхөд E_a-аас их энергитэй мөргөлдөөн олширч хурд огцом өснө. ln k-г 1/T-ийн эсрэг зурахад налуу нь −E_a/R.',
          'A higher temperature gives more collisions with energy above E_a, so the rate rises steeply. A plot of ln k against 1/T has slope −E_a/R.'
        ),
        steps: {
          mn: ['Хоёр температурт k (эсвэл хурд, эсвэл 1/хугацаа) өгөгдсөнийг харна.', 'T-г кельвинээр авна.', 'E_a = R · ln(k_2/k_1) / (1/T_1 − 1/T_2).'],
          en: ['See that k (or the rate, or 1/time) is given at two temperatures.', 'Take T in kelvin.', 'E_a = R · ln(k_2/k_1) / (1/T_1 − 1/T_2).']
        },
        example: {
          q: b('25 °C-аас 35 °C болоход урвалын хурд 2 дахин өсөв. E_a?', 'The rate doubles from 25 °C to 35 °C. Find E_a.'),
          a: {
            mn: ['1/298 − 1/308 = 1.09 × 10^{−4} К^{−1}', 'E_a = 8.314 × ln2 / (1.09 × 10^{−4}) = 5.3 × 10^{4} Ж/моль = 53 кЖ/моль'],
            en: ['1/298 − 1/308 = 1.09 × 10^{−4} K^{−1}', 'E_a = 8.314 × ln2 / (1.09 × 10^{−4}) = 5.3 × 10^{4} J/mol = 53 kJ/mol']
          }
        }
      }
    ]
  },
  {
    id: 'equilibrium',
    topics: ['equilibrium'],
    name: b('Химийн тэнцвэр', 'Chemical equilibrium'),
    intro: b(
      'Тэнцвэрийн тогтмол нь тухайн температурт тогтмол. Концентраци, даралт өөрчлөгдөхөд тэнцвэр шилжинэ, харин K зөвхөн температураар өөрчлөгдөнө.',
      'An equilibrium constant is fixed at a given temperature. Changing concentration or pressure shifts the equilibrium, but only temperature changes K.'
    ),
    formulas: [
      {
        id: 'kc',
        name: b('Тэнцвэрийн тогтмол K_c', 'Equilibrium constant K_c'),
        formula: ['aA + bB ⇌ cC + dD', 'K_c = [C]^c[D]^d / ([A]^a[B]^b)'],
        symbols: [sym('[ ]', 'тэнцвэрийн концентраци', 'equilibrium concentration', 'моль/л', 'mol/L'), sym('a, b, c, d', 'тэгшитгэлийн коэффициент', 'coefficients of the equation')],
        theory: b(
          'Хатуу бодис ба цэвэр шингэн (уусгагч ус) илэрхийлэлд орохгүй. K ≫ 1 бол бүтээгдэхүүн давамгай, K ≪ 1 бол урвалж давамгай.',
          'Solids and pure liquids (water as the solvent) are left out. K ≫ 1 means products dominate, K ≪ 1 reactants.'
        ),
        steps: {
          mn: ['Илэрхийллээ бичнэ: бүтээгдэхүүн хүртвэрт, урвалж хуваарьт, коэффициент зэрэгт.', 'Тэнцвэрийн (эхний биш) концентрацийг орлуулна.', 'K-ийн нэгжийг Δn-ээс тогтооно: (моль/л)^{Δn}.'],
          en: ['Write the expression: products on top, reactants below, coefficients as powers.', 'Put in the equilibrium (not the starting) concentrations.', 'Work out the units of K from Δn: (mol/L)^{Δn}.']
        },
        example: {
          q: b('CaCO₃(хат) ⇌ CaO(хат) + CO₂(х) ба N₂ + 3H₂ ⇌ 2NH₃ урвалын K_c-ийн илэрхийлэл?', 'Write K_c for CaCO₃(s) ⇌ CaO(s) + CO₂(g) and for N₂ + 3H₂ ⇌ 2NH₃.'),
          a: {
            mn: ['K_c = [CO₂]  (хатуу бодис орохгүй)', 'K_c = [NH₃]^2 / ([N₂][H₂]^3),  нэгж (моль/л)^{−2}'],
            en: ['K_c = [CO₂]  (solids are left out)', 'K_c = [NH₃]^2 / ([N₂][H₂]^3),  units (mol/L)^{−2}']
          }
        }
      },
      {
        id: 'ice',
        name: b('ЭӨТ хүснэгт (Эхний – Өөрчлөлт – Тэнцвэр)', 'ICE table (Initial – Change – Equilibrium)'),
        formula: [b('тэнцвэр = эхний + өөрчлөлт', 'equilibrium = initial + change'), b('өөрчлөлт = ± ν · x', 'change = ± ν · x')],
        symbols: [sym('x', 'урвалд орсон хэмжээ', 'amount that reacted', 'моль/л', 'mol/L'), sym('ν', 'коэффициент', 'coefficient')],
        theory: b('Өөрчлөлт нь коэффициентод пропорциональ: урвалжид −νx, бүтээгдэхүүнд +νx.', 'The changes follow the coefficients: −νx for reactants, +νx for products.'),
        steps: {
          mn: ['Эхний концентрацийг (моль ÷ эзлэхүүн) бичнэ.', 'Өөрчлөлтийг x-ээр илэрхийлнэ.', 'Тэнцвэрийн утгыг K-д орлуулж x-ийг олно.', 'K маш бага бол c − x ≈ c гэж хялбарчилж, дараа нь 5%-ийн дүрмээр шалгана.'],
          en: ['Write the starting concentrations (moles ÷ volume).', 'Write the changes in terms of x.', 'Put the equilibrium values into K and solve for x.', 'If K is very small, take c − x ≈ c, then check with the 5% rule.']
        },
        example: {
          q: b('H₂ + I₂ ⇌ 2HI, K_c = 49.0. 1.00 л саванд H₂, I₂ тус бүр 1.00 моль. Тэнцвэрийн концентрацууд?', 'H₂ + I₂ ⇌ 2HI, K_c = 49.0. A 1.00 L vessel holds 1.00 mol each of H₂ and I₂. Find the equilibrium concentrations.'),
          a: {
            mn: ['(2x)^2 / (1.00 − x)^2 = 49.0 → 2x / (1.00 − x) = 7.00', 'x = 7.00 / 9.00 = 0.778', '[HI] = 1.56 моль/л;  [H₂] = [I₂] = 0.222 моль/л'],
            en: ['(2x)^2 / (1.00 − x)^2 = 49.0 → 2x / (1.00 − x) = 7.00', 'x = 7.00 / 9.00 = 0.778', '[HI] = 1.56 mol/L;  [H₂] = [I₂] = 0.222 mol/L']
          }
        }
      },
      {
        id: 'kp',
        name: b('K_p ба K_c-ийн холбоо', 'K_p and K_c'),
        formula: ['K_p = p_C^c · p_D^d / (p_A^a · p_B^b)', 'K_p = K_c · (RT)^{Δn}'],
        symbols: [
          sym('p', 'хэсгийн даралт', 'partial pressure', 'атм (эсвэл бар)', 'atm (or bar)'),
          sym('Δn', 'хийн бүтээгдэхүүний мол − хийн урвалжийн мол', 'moles of gaseous products − moles of gaseous reactants'),
          sym('R', '0.08206 (атм) эсвэл 0.08314 (бар)', '0.08206 (atm) or 0.08314 (bar)', 'л·атм·моль^{−1}·К^{−1}', 'L·atm·mol^{−1}·K^{−1}')
        ],
        theory: b(
          'p_i = c_iRT тул концентрацийг даралтаар солиход (RT)^{Δn} үржигдэхүүн гарна. Δn = 0 бол K_p = K_c.',
          'Since p_i = c_iRT, swapping concentrations for pressures brings in the factor (RT)^{Δn}. When Δn = 0, K_p = K_c.'
        ),
        steps: {
          mn: ['Зөвхөн хийн бодисын молийг тоолж Δn-г олно.', 'R-ийг даралтын нэгжтэй тааруулна.', 'Орлуулна.'],
          en: ['Count only the gases to find Δn.', 'Match R to the pressure unit.', 'Substitute.']
        },
        example: {
          q: b('N₂O₄ ⇌ 2NO₂, 298 К-т K_c = 4.6 × 10^{−3}. K_p?', 'N₂O₄ ⇌ 2NO₂, K_c = 4.6 × 10^{−3} at 298 K. Find K_p.'),
          a: {
            mn: ['Δn = 2 − 1 = 1', 'K_p = 4.6 × 10^{−3} × (0.08206 × 298)^1 = 0.11'],
            en: ['Δn = 2 − 1 = 1', 'K_p = 4.6 × 10^{−3} × (0.08206 × 298)^1 = 0.11']
          }
        }
      },
      {
        id: 'combine-k',
        name: b('Урвалуудыг нэгтгэх', 'Combining reactions'),
        formula: [b('урвуу урвал: K′ = 1 / K', 'reverse reaction: K′ = 1 / K'), b('n-ээр үржүүлэх: K′ = K^n', 'multiplied by n: K′ = K^n'), b('нэмэх: K_3 = K_1 · K_2', 'added: K_3 = K_1 · K_2')],
        symbols: [sym('K′', 'өөрчилсөн урвалын тогтмол', 'constant of the changed reaction')],
        theory: b('Тэгшитгэлүүдийг нэмэхэд K-ууд нь үржигдэнэ: ΔG° = −RT ln K нэмэгддэг учраас.', 'Adding equations multiplies their K values, because ΔG° = −RT ln K adds up.'),
        steps: {
          mn: ['Хайж буй урвалыг өгөгдсөн урвалуудын нийлбэрээр илэрхийлнэ.', 'Эргүүлсэн урвалын K-г урвуулж, үржүүлсэн урвалын K-г зэрэгт дэвшүүлнэ.', 'Нэгтгэсэн урвалуудын K-г үржүүлнэ.'],
          en: ['Write the reaction you want as a sum of the reactions given.', 'Invert K for a reversed reaction; raise K to the power for a multiplied one.', 'Multiply the K values of the reactions added.']
        },
        example: {
          q: b('A ⇌ B (K_1 = 10), B ⇌ C (K_2 = 0.50). A ⇌ C ба 2C ⇌ 2A урвалын K?', 'A ⇌ B (K_1 = 10), B ⇌ C (K_2 = 0.50). Find K for A ⇌ C and for 2C ⇌ 2A.'),
          a: {
            mn: ['A ⇌ C:  K = 10 × 0.50 = 5.0', '2C ⇌ 2A:  K = (1 / 5.0)^2 = 0.040'],
            en: ['A ⇌ C:  K = 10 × 0.50 = 5.0', '2C ⇌ 2A:  K = (1 / 5.0)^2 = 0.040']
          }
        }
      },
      {
        id: 'gibbs-k',
        name: b('ΔG° ба K', 'ΔG° and K'),
        formula: ['ΔG° = −RT ln K', 'ΔG = ΔG° + RT ln Q'],
        symbols: [
          sym('Q', 'урвалын харьцаа (K-тэй ижил илэрхийлэл, тэнцвэрийн бус утгаар)', 'reaction quotient (the same expression as K, with non-equilibrium values)'),
          sym('ΔG°', 'стандарт Гиббсийн энерги', 'standard Gibbs energy', 'Ж/моль', 'J/mol')
        ],
        theory: b(
          'Q < K бол урвал шулуун чиглэлд, Q > K бол урвуу чиглэлд явна; тэнцвэрт ΔG = 0, Q = K.',
          'With Q < K the reaction goes forward, with Q > K backward; at equilibrium ΔG = 0 and Q = K.'
        ),
        steps: {
          mn: ['ΔG°-г Ж/моль-оор авна.', 'K = e^{−ΔG°/RT}.', 'Урвалын чиглэлийг Q-г K-тэй харьцуулж тогтооно.'],
          en: ['Take ΔG° in J/mol.', 'K = e^{−ΔG°/RT}.', 'Compare Q with K to find the direction.']
        },
        example: {
          q: b('298 К-т ΔG° = −33.0 кЖ/моль. K?', 'ΔG° = −33.0 kJ/mol at 298 K. Find K.'),
          a: {
            mn: ['ln K = 33 000 / (8.314 × 298) = 13.32', 'K = e^{13.32} = 6.1 × 10^{5}'],
            en: ['ln K = 33 000 / (8.314 × 298) = 13.32', 'K = e^{13.32} = 6.1 × 10^{5}']
          }
        }
      },
      {
        id: 'vant-hoff',
        name: b('Вант-Гоффын тэгшитгэл', 'van ’t Hoff equation'),
        formula: ['ln(K_2/K_1) = −(ΔH°/R) · (1/T_2 − 1/T_1)'],
        symbols: [sym('ΔH°', 'урвалын стандарт энтальпи', 'standard enthalpy of reaction', 'Ж/моль', 'J/mol'), sym('K_1, K_2', 'T_1 ба T_2 дахь тогтмол', 'constants at T_1 and T_2')],
        theory: b(
          'Экзотерм урвалын K температур өсөхөд буурна, эндотерм урвалынх өснө: Ле Шательегийн зарчмын тоон хэлбэр.',
          'For an exothermic reaction K falls as the temperature rises; for an endothermic one it rises: Le Chatelier’s principle in numbers.'
        ),
        steps: {
          mn: ['ΔH°-г Ж/моль-оор авна.', 'Хоёр температурыг кельвинээр авна.', 'ln(K_2/K_1)-г олоод K_2-г олно.'],
          en: ['Take ΔH° in J/mol.', 'Take both temperatures in kelvin.', 'Find ln(K_2/K_1), then K_2.']
        },
        example: {
          q: b('ΔH° = −92.2 кЖ/моль, 298 К-т K = 6.1 × 10^{5}. 400 К-т K?', 'ΔH° = −92.2 kJ/mol and K = 6.1 × 10^{5} at 298 K. Find K at 400 K.'),
          a: {
            mn: ['ln(K_2/K_1) = −(−92 200 / 8.314) × (1/400 − 1/298) = −9.49', 'K_2 = 6.1 × 10^{5} × e^{−9.49} = 46'],
            en: ['ln(K_2/K_1) = −(−92 200 / 8.314) × (1/400 − 1/298) = −9.49', 'K_2 = 6.1 × 10^{5} × e^{−9.49} = 46']
          }
        }
      }
    ]
  },
  {
    id: 'acids-bases',
    topics: ['acids-bases'],
    name: b('Хүчил, суурь, уусах чадвар', 'Acids, bases and solubility'),
    intro: b(
      'pH-ийн тооцоонд эхлээд хүчил (суурь) хүчтэй эсвэл сул эсэхийг ялгана: хүчтэй нь бүрэн задарна, сул нь K_a-аар тэнцвэрт байна. Тооцоо 25 °C-т.',
      'For pH, first decide whether the acid (base) is strong or weak: a strong one splits up completely, a weak one sits at equilibrium with K_a. Values at 25 °C.'
    ),
    formulas: [
      {
        id: 'ph',
        name: b('pH ба pOH', 'pH and pOH'),
        formula: ['pH = −lg[H^+]', 'pOH = −lg[OH^−]', 'pH + pOH = 14.00', 'K_w = [H^+][OH^−] = 1.0 × 10^{−14}'],
        symbols: [sym('[H^+]', 'устөрөгчийн ионы концентраци', 'hydrogen-ion concentration', 'моль/л', 'mol/L')],
        theory: b(
          'Хүчтэй хүчил, суурь бүрэн задардаг: [H^+] нь хүчлийн концентрацийг ялгарах H^+-ийн тоогоор үржүүлсэнтэй тэнцүү.',
          'Strong acids and bases split up completely: [H^+] is the acid’s concentration times the number of H^+ it gives.'
        ),
        steps: {
          mn: ['[H^+] эсвэл [OH^−]-г олно (Ba(OH)₂ зэрэгт ионыг тоолж).', 'Аравтын логарифм авна.', 'Суурийн хувьд pH = 14 − pOH.'],
          en: ['Find [H^+] or [OH^−] (count the ions for Ba(OH)₂ and the like).', 'Take the base-10 logarithm.', 'For a base, pH = 14 − pOH.']
        },
        example: {
          q: b('0.0050 М Ba(OH)₂ уусмалын pH?', 'Find the pH of 0.0050 M Ba(OH)₂.'),
          a: {
            mn: ['[OH^−] = 2 × 0.0050 = 0.010 моль/л', 'pOH = 2.00 → pH = 12.00'],
            en: ['[OH^−] = 2 × 0.0050 = 0.010 mol/L', 'pOH = 2.00 → pH = 12.00']
          }
        }
      },
      {
        id: 'weak-acid',
        name: b('Сул хүчил', 'Weak acid'),
        formula: ['K_a = [H^+][A^−] / [HA]', '[H^+] ≈ √(K_a · c)', 'α = √(K_a / c)'],
        symbols: [sym('c', 'хүчлийн эхний концентраци', 'starting concentration of the acid', 'моль/л', 'mol/L'), sym('α', 'задралын зэрэг', 'degree of dissociation')],
        theory: b('Сул хүчлийн бага хэсэг л задарна; α < 5% бол c − x ≈ c гэж хялбарчилна.', 'Only a small part of a weak acid splits up; with α < 5%, take c − x ≈ c.'),
        steps: {
          mn: ['HA ⇌ H^+ + A^− тэнцвэрийн илэрхийллийг бичнэ.', '[H^+] = [A^−] = x, [HA] = c − x гэж авна.', 'Хялбарчилж x-г олно, дараа нь x/c < 5% эсэхийг шалгана; үгүй бол квадрат тэгшитгэл бодно.'],
          en: ['Write the expression for HA ⇌ H^+ + A^−.', 'Take [H^+] = [A^−] = x and [HA] = c − x.', 'Simplify to find x, then check x/c < 5%; if not, solve the quadratic.']
        },
        example: {
          q: b('0.10 М CH₃COOH, K_a = 1.8 × 10^{−5}. pH ба α?', '0.10 M CH₃COOH, K_a = 1.8 × 10^{−5}. Find the pH and α.'),
          a: {
            mn: ['[H^+] = √(1.8 × 10^{−5} × 0.10) = 1.34 × 10^{−3} моль/л', 'pH = 2.87;  α = 1.34 × 10^{−3} / 0.10 = 1.3%'],
            en: ['[H^+] = √(1.8 × 10^{−5} × 0.10) = 1.34 × 10^{−3} mol/L', 'pH = 2.87;  α = 1.34 × 10^{−3} / 0.10 = 1.3%']
          }
        }
      },
      {
        id: 'ka-kb',
        name: b('Хосмог хүчил ба суурь', 'Conjugate acid–base pairs'),
        formula: ['K_a · K_b = K_w', 'pK_a + pK_b = 14.00', 'pK = −lg K'],
        symbols: [sym('K_b', 'суурийн задралын тогтмол', 'base dissociation constant')],
        theory: b(
          'Хүчил хүчтэй байх тусам хосмог суурь нь сул. Давсны гидролизийг үүгээр тооцно: NH₄Cl хүчиллэг, CH₃COONa шүлтлэг.',
          'The stronger the acid, the weaker its conjugate base. Salt hydrolysis is worked out this way: NH₄Cl is acidic, CH₃COONa alkaline.'
        ),
        steps: {
          mn: ['Ионы хосмог хүчил (суурь)-ийн K-г K_w-ээс олно.', 'Сул хүчил (суурь)-ийн томьёогоор [H^+] ([OH^−])-г олно.'],
          en: ['Find the K of the ion’s conjugate acid (base) from K_w.', 'Use the weak-acid (weak-base) formula for [H^+] ([OH^−]).']
        },
        example: {
          q: b('NH₃-ийн K_b = 1.8 × 10^{−5}. 0.10 М NH₄Cl уусмалын pH?', 'K_b of NH₃ is 1.8 × 10^{−5}. Find the pH of 0.10 M NH₄Cl.'),
          a: {
            mn: ['K_a(NH₄^+) = 1.0 × 10^{−14} / (1.8 × 10^{−5}) = 5.6 × 10^{−10}', '[H^+] = √(5.6 × 10^{−10} × 0.10) = 7.5 × 10^{−6} → pH = 5.13'],
            en: ['K_a(NH₄^+) = 1.0 × 10^{−14} / (1.8 × 10^{−5}) = 5.6 × 10^{−10}', '[H^+] = √(5.6 × 10^{−10} × 0.10) = 7.5 × 10^{−6} → pH = 5.13']
          }
        }
      },
      {
        id: 'buffer',
        name: b('Буфер уусмал (Гендерсон–Хассельбальх)', 'Buffer solution (Henderson–Hasselbalch)'),
        formula: ['pH = pK_a + lg([A^−] / [HA])'],
        symbols: [sym('[A^−]', 'хосмог суурь (давс)', 'conjugate base (the salt)', 'моль/л', 'mol/L'), sym('[HA]', 'сул хүчил', 'weak acid', 'моль/л', 'mol/L')],
        theory: b(
          'Сул хүчил ба түүний давсны холимог бага хэмжээний хүчил, шүлт нэмэхэд pH-ээ бараг өөрчлөхгүй. [A^−] = [HA] үед pH = pK_a.',
          'A weak acid with its salt barely changes pH when a little acid or alkali is added. When [A^−] = [HA], pH = pK_a.'
        ),
        steps: {
          mn: ['Хүчил ба давсны молийг олно (нэг уусмалд байгаа тул молийн харьцаа хангалттай).', 'Хүчтэй хүчил (шүлт) нэмсэн бол эхлээд урвалаар молийг өөрчилнө.', 'Томьёонд орлуулна.'],
          en: ['Find the moles of acid and salt (in one solution the mole ratio is enough).', 'If strong acid (alkali) is added, first change the moles by the reaction.', 'Substitute.']
        },
        example: {
          q: b('0.10 М CH₃COOH ба 0.20 М CH₃COONa холимог. pH? (K_a = 1.8 × 10^{−5})', 'A mixture of 0.10 M CH₃COOH and 0.20 M CH₃COONa. Find the pH. (K_a = 1.8 × 10^{−5})'),
          a: {
            mn: ['pK_a = −lg(1.8 × 10^{−5}) = 4.74', 'pH = 4.74 + lg(0.20 / 0.10) = 5.05'],
            en: ['pK_a = −log(1.8 × 10^{−5}) = 4.74', 'pH = 4.74 + log(0.20 / 0.10) = 5.05']
          }
        }
      },
      {
        id: 'ksp',
        name: b('Уусах чадварын үржвэр K_{sp}', 'Solubility product K_{sp}'),
        formula: [b('A_xB_y(хат) ⇌ xA^{y+} + yB^{x−}', 'A_xB_y(s) ⇌ xA^{y+} + yB^{x−}'), 'K_{sp} = [A^{y+}]^x · [B^{x−}]^y', 'AB: s = √K_{sp};   AB₂: s = ∛(K_{sp} / 4)'],
        symbols: [sym('s', 'уусах чадвар', 'solubility', 'моль/л', 'mol/L')],
        theory: b(
          'Ханасан уусмал дахь ионуудын концентрацийн үржвэр тогтмол. Ионы үржвэр K_{sp}-ээс их бол тунадас үүснэ. Нийтлэг ион уусах чадварыг бууруулна.',
          'In a saturated solution the product of the ion concentrations is constant. A precipitate forms when the ion product exceeds K_{sp}. A common ion lowers the solubility.'
        ),
        steps: {
          mn: ['Задралын тэгшитгэлээс ион бүрийн концентрацийг s-ээр илэрхийлнэ.', 'K_{sp}-д орлуулж s-ийг олно.', 'Тунадас үүсэх эсэхийг ионы үржвэр Q-г K_{sp}-тэй харьцуулж шийднэ.'],
          en: ['From the dissolving equation, write each ion’s concentration in terms of s.', 'Put them into K_{sp} and solve for s.', 'Compare the ion product Q with K_{sp} to decide whether a precipitate forms.']
        },
        example: {
          q: b('K_{sp}(AgCl) = 1.8 × 10^{−10}, K_{sp}(CaF₂) = 3.9 × 10^{−11}. Уусах чадвар?', 'K_{sp}(AgCl) = 1.8 × 10^{−10}, K_{sp}(CaF₂) = 3.9 × 10^{−11}. Find the solubilities.'),
          a: {
            mn: ['AgCl:  s = √(1.8 × 10^{−10}) = 1.3 × 10^{−5} моль/л', 'CaF₂:  K_{sp} = s · (2s)^2 = 4s^3 → s = ∛(9.8 × 10^{−12}) = 2.1 × 10^{−4} моль/л'],
            en: ['AgCl:  s = √(1.8 × 10^{−10}) = 1.3 × 10^{−5} mol/L', 'CaF₂:  K_{sp} = s · (2s)^2 = 4s^3 → s = ∛(9.8 × 10^{−12}) = 2.1 × 10^{−4} mol/L']
          }
        }
      }
    ]
  },
  {
    id: 'electrochemistry',
    topics: ['electrochemistry', 'redox'],
    name: b('Исэлдэн ангижрал ба цахилгаан хими', 'Redox and electrochemistry'),
    intro: b(
      'Катод дээр ангижрал, анод дээр исэлдэл явагдана. Стандарт потенциал нь ангижралын хагас урвалынх; их байх тусам исэлдүүлэгч хүчтэй.',
      'Reduction takes place at the cathode and oxidation at the anode. Standard potentials are for the reduction half-reaction; the higher it is, the stronger the oxidant.'
    ),
    formulas: [
      {
        id: 'redox-balance',
        name: b('Исэлдэн ангижрах урвалыг тэнцүүлэх', 'Balancing redox equations'),
        formula: [b('алдсан e^− = авсан e^−', 'electrons lost = electrons gained')],
        symbols: [sym('e^−', 'электрон', 'electron')],
        theory: b(
          'Хагас урвал бүрийг масс ба цэнэгээр тэнцүүлж, электроны тоо тэнцэх хүртэл үржүүлээд нэмнэ. Хүчиллэг орчинд H^+ ба H₂O, шүлтлэг орчинд OH^− ба H₂O ашиглана.',
          'Balance each half-reaction for mass and charge, multiply until the electrons match, then add. Use H^+ and H₂O in acid, OH^− and H₂O in alkali.'
        ),
        steps: {
          mn: ['Исэлдэлтийн зэрэг нь өөрчлөгдсөн атомуудыг олно.', 'Хагас урвал бүрийг бичиж O-г H₂O-оор, H-г H^+-ээр тэнцүүлнэ.', 'Цэнэгийг электроноор тэнцүүлнэ.', 'Электроны тоог тэнцүүлж нэмнэ.'],
          en: ['Find the atoms whose oxidation state changes.', 'Write each half-reaction; balance O with H₂O and H with H^+.', 'Balance the charge with electrons.', 'Match the electrons and add.']
        },
        example: {
          q: b('Хүчиллэг орчинд MnO₄^− ба Fe^{2+}-ийн урвал. 0.0200 М KMnO₄-ийн 20.0 мл хэдэн моль Fe^{2+}-тэй урвалд орох вэ?', 'MnO₄^− with Fe^{2+} in acid. How many moles of Fe^{2+} react with 20.0 mL of 0.0200 M KMnO₄?'),
          a: {
            mn: ['MnO₄^− + 8H^+ + 5e^− → Mn^{2+} + 4H₂O;   Fe^{2+} → Fe^{3+} + e^− (× 5)', 'MnO₄^− + 5Fe^{2+} + 8H^+ → Mn^{2+} + 5Fe^{3+} + 4H₂O', 'n(Fe^{2+}) = 5 × 0.0200 × 0.0200 = 2.00 × 10^{−3} моль'],
            en: ['MnO₄^− + 8H^+ + 5e^− → Mn^{2+} + 4H₂O;   Fe^{2+} → Fe^{3+} + e^− (× 5)', 'MnO₄^− + 5Fe^{2+} + 8H^+ → Mn^{2+} + 5Fe^{3+} + 4H₂O', 'n(Fe^{2+}) = 5 × 0.0200 × 0.0200 = 2.00 × 10^{−3} mol']
          }
        }
      },
      {
        id: 'cell-emf',
        name: b('Гальваник элементийн ЦХХ', 'EMF of a cell'),
        formula: [b('E°_{элемент} = E°(катод) − E°(анод)', 'E°_{cell} = E°(cathode) − E°(anode)')],
        symbols: [sym('E°', 'стандарт ангижралын потенциал', 'standard reduction potential', 'В', 'V')],
        theory: b(
          'Хоёр хагас урвалын стандарт потенциалыг харьцуулна: их потенциалтай нь катод болж ангижирна. E° > 0 бол урвал өөрөө явагдана.',
          'Compare the two standard potentials: the higher one is the cathode and is reduced. With E° > 0 the reaction goes by itself.'
        ),
        steps: {
          mn: ['Хоёр хагас урвалын E°-г хүснэгтээс авна.', 'Их нь катод, бага нь анод.', 'Хагас урвалыг үржүүлэхэд E° өөрчлөгдөхгүй.'],
          en: ['Take both E° values from the table.', 'The higher is the cathode, the lower the anode.', 'Multiplying a half-reaction does not change E°.']
        },
        example: {
          q: b('Zn | Zn^{2+} || Cu^{2+} | Cu. E°(Zn^{2+}/Zn) = −0.76 В, E°(Cu^{2+}/Cu) = +0.34 В. E°?', 'Zn | Zn^{2+} || Cu^{2+} | Cu. E°(Zn^{2+}/Zn) = −0.76 V, E°(Cu^{2+}/Cu) = +0.34 V. Find E°.'),
          a: {
            mn: ['E° = 0.34 − (−0.76) = 1.10 В', 'анод: Zn → Zn^{2+} + 2e^−;   катод: Cu^{2+} + 2e^− → Cu'],
            en: ['E° = 0.34 − (−0.76) = 1.10 V', 'anode: Zn → Zn^{2+} + 2e^−;   cathode: Cu^{2+} + 2e^− → Cu']
          }
        }
      },
      {
        id: 'gibbs-emf',
        name: b('ЦХХ, ΔG° ба K', 'EMF, ΔG° and K'),
        formula: ['ΔG° = −nFE°', 'lg K = n · E° / 0.0592   (25 °C)'],
        symbols: [
          sym('n', 'шилжих электроны моль', 'moles of electrons transferred'),
          sym('F', '96 485', '96 485', 'Кл/моль', 'C/mol'),
          sym('E°', 'элементийн стандарт ЦХХ', 'standard EMF of the cell', 'В', 'V')
        ],
        theory: b('Цахилгаан ажил нь Гиббсийн энергийн бууралттай тэнцүү. Бага E°-д ч K маш их болдог.', 'The electrical work equals the fall in Gibbs energy. Even a small E° gives a very large K.'),
        steps: {
          mn: ['Нийт урвалд шилжих электроны тоо n-г олно.', 'ΔG°-г Ж-ээр гаргаад кЖ руу шилжүүлнэ.', 'K-г lg K = nE° / 0.0592-оор олно.'],
          en: ['Find n, the electrons transferred in the overall reaction.', 'Work out ΔG° in J and turn it into kJ.', 'Find K from log K = nE° / 0.0592.']
        },
        example: {
          q: b('Даниелийн элемент: E° = 1.10 В, n = 2. ΔG° ба K?', 'Daniell cell: E° = 1.10 V, n = 2. Find ΔG° and K.'),
          a: {
            mn: ['ΔG° = −2 × 96 485 × 1.10 = −2.12 × 10^{5} Ж = −212 кЖ/моль', 'lg K = 2 × 1.10 / 0.0592 = 37.16 → K = 1.4 × 10^{37}'],
            en: ['ΔG° = −2 × 96 485 × 1.10 = −2.12 × 10^{5} J = −212 kJ/mol', 'log K = 2 × 1.10 / 0.0592 = 37.16 → K = 1.4 × 10^{37}']
          }
        }
      },
      {
        id: 'nernst',
        name: b('Нернстийн тэгшитгэл', 'Nernst equation'),
        formula: ['E = E° − (RT / nF) · ln Q', 'E = E° − (0.0592 / n) · lg Q   (25 °C)', b('Ox + ne^− → Red:   E = E° + (0.0592 / n) · lg([Ox] / [Red])', 'Ox + ne^− → Red:   E = E° + (0.0592 / n) · log([Ox] / [Red])')],
        symbols: [sym('Q', 'урвалын харьцаа', 'reaction quotient'), sym('[Ox], [Red]', 'исэлдсэн ба ангижирсан хэлбэрийн концентраци (хатуу металл 1)', 'concentrations of the oxidised and reduced forms (a solid metal counts as 1)', 'моль/л', 'mol/L')],
        theory: b(
          'Стандарт бус концентрацид потенциал өөрчлөгдөнө: исэлдсэн хэлбэрийн концентраци өсөхөд ангижралын потенциал өснө.',
          'Away from standard concentrations the potential changes: more of the oxidised form raises the reduction potential.'
        ),
        steps: {
          mn: ['Хагас урвал эсвэл нийт урвалын Q-г бичнэ.', 'n-г олно.', '25 °C-т 0.0592/n хэлбэрийг, өөр температурт RT/nF хэлбэрийг ашиглана.'],
          en: ['Write Q for the half-reaction or the whole reaction.', 'Find n.', 'At 25 °C use 0.0592/n; at another temperature use RT/nF.']
        },
        example: {
          q: b('Cu^{2+}/Cu, E° = +0.34 В, [Cu^{2+}] = 0.010 моль/л. E?', 'Cu^{2+}/Cu, E° = +0.34 V, [Cu^{2+}] = 0.010 mol/L. Find E.'),
          a: {
            mn: ['E = 0.34 + (0.0592 / 2) × lg 0.010', 'E = 0.34 − 0.059 = 0.28 В'],
            en: ['E = 0.34 + (0.0592 / 2) × log 0.010', 'E = 0.34 − 0.059 = 0.28 V']
          }
        }
      },
      {
        id: 'faraday',
        name: b('Фарадейн хууль (электролиз)', 'Faraday’s law (electrolysis)'),
        formula: ['Q = I · t', 'n(e^−) = Q / F', 'm = M · I · t / (z · F)'],
        symbols: [
          sym('I', 'гүйдлийн хүч', 'current', 'А', 'A'),
          sym('t', 'хугацаа', 'time', 'с', 's'),
          sym('Q', 'цэнэг', 'charge', 'Кл', 'C'),
          sym('z', '1 моль бодист шаардлагатай электроны моль', 'moles of electrons needed per mole of substance')
        ],
        theory: b('Электрод дээр ялгарах бодисын хэмжээ дамжсан цэнэгт пропорциональ.', 'The amount of substance set free at an electrode is proportional to the charge passed.'),
        steps: {
          mn: ['Хугацааг секундээр авна.', 'Электроны молийг олно.', 'Хагас урвалын харьцаагаар бодисын молийг олно (Cu^{2+} + 2e^− → Cu: 2 : 1).', 'Массыг олно; хий бол эзлэхүүнийг олно.'],
          en: ['Take the time in seconds.', 'Find the moles of electrons.', 'Use the half-reaction’s ratio for the moles of substance (Cu^{2+} + 2e^− → Cu: 2 : 1).', 'Find the mass, or the volume for a gas.']
        },
        example: {
          q: b('CuSO₄ уусмалаар 2.00 А гүйдлийг 30.0 мин дамжуулав. Хэдэн грамм Cu ялгарах вэ?', 'A current of 2.00 A passes through CuSO₄ solution for 30.0 min. What mass of Cu forms?'),
          a: {
            mn: ['Q = 2.00 × 1800 = 3600 Кл', 'n(e^−) = 3600 / 96 485 = 0.0373 моль → n(Cu) = 0.0187 моль', 'm = 0.0187 × 63.55 = 1.19 г'],
            en: ['Q = 2.00 × 1800 = 3600 C', 'n(e^−) = 3600 / 96 485 = 0.0373 mol → n(Cu) = 0.0187 mol', 'm = 0.0187 × 63.55 = 1.19 g']
          }
        }
      }
    ]
  },
  {
    id: 'atomic-structure',
    topics: ['atomic-structure'],
    name: b('Атомын бүтэц ба цөмийн хими', 'Atomic structure and nuclear chemistry'),
    intro: b('Гэрлийн квант, электроны энергийн түвшин, изотоп, радиоидэвхт задралын тооцоо.', 'Light quanta, electron energy levels, isotopes and radioactive decay.'),
    formulas: [
      {
        id: 'photon',
        name: b('Фотоны энерги', 'Photon energy'),
        formula: ['E = hν = hc / λ', 'c = λν'],
        symbols: [
          sym('h', '6.626 × 10^{−34}', '6.626 × 10^{−34}', 'Ж·с', 'J·s'),
          sym('c', '2.998 × 10^{8}', '2.998 × 10^{8}', 'м/с', 'm/s'),
          sym('λ', 'долгионы урт', 'wavelength', 'м', 'm'),
          sym('ν', 'давтамж', 'frequency', 'с^{−1} (Гц)', 's^{−1} (Hz)')
        ],
        theory: b('Гэрэл квантаар шингэж, ялгарна. Долгионы урт богино байх тусам фотоны энерги их.', 'Light is taken in and given out in quanta. The shorter the wavelength, the more energy per photon.'),
        steps: {
          mn: ['λ-г метрээр авна (1 нм = 10^{−9} м).', 'Нэг фотоны энергийг олно.', '1 моль фотоны энергийг N_A-аар үржүүлж олно.'],
          en: ['Take λ in metres (1 nm = 10^{−9} m).', 'Find the energy of one photon.', 'Multiply by N_A for one mole of photons.']
        },
        example: {
          q: b('500 нм гэрлийн 1 фотон ба 1 моль фотоны энерги?', 'Find the energy of one photon and of one mole of photons of 500 nm light.'),
          a: {
            mn: ['E = 6.626 × 10^{−34} × 2.998 × 10^{8} / (500 × 10^{−9}) = 3.97 × 10^{−19} Ж', 'E_m = 3.97 × 10^{−19} × 6.022 × 10^{23} = 239 кЖ/моль'],
            en: ['E = 6.626 × 10^{−34} × 2.998 × 10^{8} / (500 × 10^{−9}) = 3.97 × 10^{−19} J', 'E_m = 3.97 × 10^{−19} × 6.022 × 10^{23} = 239 kJ/mol']
          }
        }
      },
      {
        id: 'bohr',
        name: b('Устөрөгчийн атомын спектр', 'Hydrogen atom spectrum'),
        formula: [b('E_n = −2.18 × 10^{−18} Ж / n^2 = −13.6 эВ / n^2', 'E_n = −2.18 × 10^{−18} J / n^2 = −13.6 eV / n^2'), '1/λ = R_H · (1/n_1^2 − 1/n_2^2)'],
        symbols: [sym('n', 'үндсэн квант тоо', 'principal quantum number'), sym('R_H', '1.097 × 10^{7}', '1.097 × 10^{7}', 'м^{−1}', 'm^{−1}'), sym('n_1 < n_2', 'доод ба дээд түвшин', 'lower and upper level')],
        theory: b(
          'Электрон дээд түвшнээс доод түвшинд шилжихэд энергийн зөрүүг фотон болгон ялгаруулна. n_1 = 1 Лайман (хэт ягаан), n_1 = 2 Бальмер (үзэгдэх), n_1 = 3 Пашен (хэт улаан).',
          'An electron falling from a higher to a lower level gives out the energy difference as a photon. n_1 = 1 Lyman (ultraviolet), n_1 = 2 Balmer (visible), n_1 = 3 Paschen (infrared).'
        ),
        steps: {
          mn: ['Шилжилтийн n_1 ба n_2-г тогтооно.', '1/λ-г олж урвуулна.', 'Ионжуулах энерги: n_2 = ∞ (H: 13.6 эВ = 1312 кЖ/моль).'],
          en: ['Identify n_1 and n_2 of the transition.', 'Find 1/λ and invert it.', 'Ionisation energy: n_2 = ∞ (H: 13.6 eV = 1312 kJ/mol).']
        },
        example: {
          q: b('n = 3 → n = 2 шилжилтийн долгионы урт?', 'Find the wavelength of the n = 3 → n = 2 transition.'),
          a: {
            mn: ['1/λ = 1.097 × 10^{7} × (1/4 − 1/9) = 1.524 × 10^{6} м^{−1}', 'λ = 6.56 × 10^{−7} м = 656 нм (улаан)'],
            en: ['1/λ = 1.097 × 10^{7} × (1/4 − 1/9) = 1.524 × 10^{6} m^{−1}', 'λ = 6.56 × 10^{−7} m = 656 nm (red)']
          }
        }
      },
      {
        id: 'de-broglie',
        name: b('Де Бройлийн долгионы урт', 'de Broglie wavelength'),
        formula: ['λ = h / (m · v)'],
        symbols: [sym('m', 'бөөмийн масс', 'mass of the particle', 'кг', 'kg'), sym('v', 'хурд', 'speed', 'м/с', 'm/s')],
        theory: b('Хөдөлж буй бөөм долгионы шинжтэй. Электрон шиг бага масстай бөөмийн долгионы урт атомын хэмжээтэй ойр.', 'A moving particle behaves as a wave. For a light particle such as an electron the wavelength is close to the size of an atom.'),
        steps: {
          mn: ['Массыг кг-аар авна (молийн массаас бол N_A-д хувааж, 1000-д хуваана).', 'Орлуулна.'],
          en: ['Take the mass in kg (from a molar mass, divide by N_A and by 1000).', 'Substitute.']
        },
        example: {
          q: b('1.0 × 10^{6} м/с хурдтай электроны долгионы урт? (m_e = 9.109 × 10^{−31} кг)', 'Find the wavelength of an electron moving at 1.0 × 10^{6} m/s. (m_e = 9.109 × 10^{−31} kg)'),
          a: {
            mn: ['λ = 6.626 × 10^{−34} / (9.109 × 10^{−31} × 1.0 × 10^{6})', 'λ = 7.3 × 10^{−10} м = 0.73 нм'],
            en: ['λ = 6.626 × 10^{−34} / (9.109 × 10^{−31} × 1.0 × 10^{6})', 'λ = 7.3 × 10^{−10} m = 0.73 nm']
          }
        }
      },
      {
        id: 'isotopes',
        name: b('Изотопын дундаж атомын масс', 'Average atomic mass from isotopes'),
        formula: ['A_r = Σ x_i · m_i'],
        symbols: [sym('x_i', 'изотопын эзлэх хэсэг (бутархай, нийлбэр 1)', 'fraction of the isotope (decimal, adding to 1)'), sym('m_i', 'изотопын харьцангуй масс', 'relative isotopic mass')],
        theory: b('Элементийн атомын масс нь байгаль дахь изотопуудынх нь жигнэсэн дундаж.', 'An element’s atomic mass is the weighted mean of its natural isotopes.'),
        steps: {
          mn: ['Хувийг бутархай болгоно.', 'Изотоп бүрийн массаар үржүүлж нэмнэ.', 'Нэг хувь мэдэгдэхгүй бол x ба 1 − x гэж тэгшитгэл зохионо.'],
          en: ['Turn the percentages into decimals.', 'Multiply by each isotope’s mass and add.', 'If one fraction is unknown, call them x and 1 − x and solve.']
        },
        example: {
          q: b('³⁵Cl (34.969) 75.77%, ³⁷Cl (36.966) 24.23%. A_r(Cl)?', '³⁵Cl (34.969) 75.77%, ³⁷Cl (36.966) 24.23%. Find A_r(Cl).'),
          a: {
            mn: ['A_r = 0.7577 × 34.969 + 0.2423 × 36.966', 'A_r = 35.45'],
            en: ['A_r = 0.7577 × 34.969 + 0.2423 × 36.966', 'A_r = 35.45']
          }
        }
      },
      {
        id: 'decay',
        name: b('Радиоидэвхт задрал', 'Radioactive decay'),
        formula: ['N = N_0 · (½)^{t/t½}', 'λ = ln2 / t_{½}', 'N = N_0 · e^{−λt}'],
        symbols: [sym('N', 'үлдсэн цөмийн тоо (эсвэл масс, идэвх)', 'nuclei left (or mass, or activity)'), sym('t_{½}', 'хагас задрах хугацаа', 'half-life'), sym('λ', 'задралын тогтмол', 'decay constant', 'хугацаа^{−1}', 'time^{−1}')],
        theory: b('Радиоидэвхт задрал 1-р эрэмбийн процесс: хагас задрах хугацаа тогтмол, температураас бараг хамаарахгүй.', 'Radioactive decay is first order: the half-life is constant and hardly depends on temperature.'),
        steps: {
          mn: ['Үлдсэн хэсгийг N / N_0 гэж бичнэ.', 'Хагас задрах хугацааны тоо t / t_{½}-г олно.', 'Бүхэл биш бол логарифмаар: t = t_{½} · lg(N_0/N) / lg2.'],
          en: ['Write the part left as N / N_0.', 'Find the number of half-lives, t / t_{½}.', 'If it is not whole, use logarithms: t = t_{½} · log(N_0/N) / log 2.']
        },
        example: {
          q: b('¹⁴C (t_{½} = 5730 жил) дээжид анхны хэмжээний 25% үлджээ. Дээжийн нас?', 'A sample keeps 25% of its first ¹⁴C (t_{½} = 5730 years). How old is it?'),
          a: {
            mn: ['N / N_0 = 0.25 = (½)^2', 't = 2 × 5730 = 11 460 жил'],
            en: ['N / N_0 = 0.25 = (½)^2', 't = 2 × 5730 = 11 460 years']
          }
        }
      }
    ]
  },
  {
    id: 'organic',
    topics: ['organic'],
    name: b('Органик хими', 'Organic chemistry'),
    intro: b(
      'Органик бодлогын тооцоо ихэвчлэн томьёо тогтоохоос эхэлдэг: шаталтын бүтээгдэхүүн, ханаагүйн зэрэг, гомологийн цувааны ерөнхий томьёо.',
      'Organic calculations usually start by finding a formula: from the combustion products, the degree of unsaturation or a homologous series’ general formula.'
    ),
    formulas: [
      {
        id: 'combustion',
        name: b('Шаталтын шинжилгээ', 'Combustion analysis'),
        formula: ['n(C) = n(CO₂),   n(H) = 2 · n(H₂O)', b('m(O) = m(дээж) − m(C) − m(H)', 'm(O) = m(sample) − m(C) − m(H)')],
        symbols: [sym('m', 'масс', 'mass', 'г', 'g'), sym('n', 'бодисын тоо хэмжээ', 'amount of substance', 'моль', 'mol')],
        theory: b('Бодисын бүх нүүрстөрөгч CO₂, бүх устөрөгч H₂O болж шатна; хүчилтөрөгчийг массын зөрүүгээр олно.', 'All the carbon burns to CO₂ and all the hydrogen to H₂O; the oxygen comes from the difference in mass.'),
        steps: {
          mn: ['CO₂ ба H₂O-ийн молийг олно.', 'C ба H-ийн массыг олно.', 'O-ийн массыг зөрүүгээр олно.', 'Молийн харьцаагаар эмпирик томьёо бичнэ.'],
          en: ['Find the moles of CO₂ and H₂O.', 'Find the masses of C and H.', 'Find the mass of O by difference.', 'Write the empirical formula from the mole ratio.']
        },
        example: {
          q: b('0.600 г бодис (C, H, O) шатахад 0.880 г CO₂ ба 0.360 г H₂O үүсэв. M = 60 г/моль. Томьёо?', 'Burning 0.600 g of a compound of C, H and O gives 0.880 g of CO₂ and 0.360 g of H₂O. M = 60 g/mol. Find the formula.'),
          a: {
            mn: ['n(C) = 0.880 / 44.01 = 0.0200 моль → 0.240 г;   n(H) = 2 × 0.360 / 18.02 = 0.0400 моль → 0.040 г', 'm(O) = 0.600 − 0.240 − 0.040 = 0.320 г → n(O) = 0.0200 моль', 'C : H : O = 1 : 2 : 1 → CH₂O (30);  k = 60 / 30 = 2 → C₂H₄O₂'],
            en: ['n(C) = 0.880 / 44.01 = 0.0200 mol → 0.240 g;   n(H) = 2 × 0.360 / 18.02 = 0.0400 mol → 0.040 g', 'm(O) = 0.600 − 0.240 − 0.040 = 0.320 g → n(O) = 0.0200 mol', 'C : H : O = 1 : 2 : 1 → CH₂O (30);  k = 60 / 30 = 2 → C₂H₄O₂']
          }
        }
      },
      {
        id: 'dbe',
        name: b('Ханаагүйн зэрэг', 'Degree of unsaturation'),
        formula: ['DBE = C − H/2 − X/2 + N/2 + 1'],
        symbols: [sym('C, H, N, X', 'нүүрстөрөгч, устөрөгч, азот, галогены атомын тоо (O тооцогдохгүй)', 'numbers of carbon, hydrogen, nitrogen and halogen atoms (O does not count)')],
        theory: b('Нэг давхар холбоо эсвэл нэг цагираг тус бүр 1, гурвалсан холбоо 2-оор тоологдоно. Бензолын цагираг = 4.', 'Each double bond or ring counts 1, a triple bond 2. A benzene ring counts 4.'),
        steps: {
          mn: ['Молекул томьёоноос атомуудыг тоолно.', 'Томьёонд орлуулна.', 'DBE-ээс боломжит бүтцийг таамаглана (4 ба түүнээс их бол бензолын цагираг байж магадгүй).'],
          en: ['Count the atoms in the molecular formula.', 'Substitute.', 'Use the DBE to guess possible structures (4 or more may mean a benzene ring).']
        },
        example: {
          q: b('C₆H₆ ба C₄H₈O-ийн ханаагүйн зэрэг?', 'Find the degree of unsaturation of C₆H₆ and C₄H₈O.'),
          a: {
            mn: ['C₆H₆: 6 − 6/2 + 1 = 4 (цагираг + 3 C=C)', 'C₄H₈O: 4 − 8/2 + 1 = 1 (C=O, C=C эсвэл цагираг)'],
            en: ['C₆H₆: 6 − 6/2 + 1 = 4 (a ring + 3 C=C)', 'C₄H₈O: 4 − 8/2 + 1 = 1 (C=O, C=C or a ring)']
          }
        }
      },
      {
        id: 'homologous',
        name: b('Гомологийн цувааны ерөнхий томьёо', 'General formulas of homologous series'),
        formula: [
          b('алкан C_nH_{2n+2}   (M = 14n + 2)', 'alkane C_nH_{2n+2}   (M = 14n + 2)'),
          b('алкен, циклоалкан C_nH_{2n}   (M = 14n)', 'alkene, cycloalkane C_nH_{2n}   (M = 14n)'),
          b('алкин, диен C_nH_{2n−2}   (M = 14n − 2)', 'alkyne, diene C_nH_{2n−2}   (M = 14n − 2)'),
          b('нэг атомт ханасан спирт C_nH_{2n+1}OH   (M = 14n + 18)', 'saturated alcohol C_nH_{2n+1}OH   (M = 14n + 18)'),
          b('ханасан карбоны хүчил C_nH_{2n+1}COOH   (M = 14n + 46)', 'saturated carboxylic acid C_nH_{2n+1}COOH   (M = 14n + 46)')
        ],
        symbols: [sym('n', 'нүүрстөрөгчийн атомын тоо (хүчилд: COOH-аас бусад)', 'number of carbon atoms (for an acid: apart from COOH)')],
        theory: b('Цувааны гишүүн бүр CH₂ (14 г/моль)-оор ялгаатай. Молийн массаас n-г шууд олно.', 'Each member of a series differs by CH₂ (14 g/mol). The molar mass gives n directly.'),
        steps: {
          mn: ['Цувааг урвалын шинжээр нь тогтооно.', 'M-ийг n-ээр илэрхийлнэ.', 'Тэгшитгэл бодож n-г олно.'],
          en: ['Identify the series from its reactions.', 'Write M in terms of n.', 'Solve for n.']
        },
        example: {
          q: b('Алканы M = 72 г/моль. Томьёо?', 'An alkane has M = 72 g/mol. Find its formula.'),
          a: {
            mn: ['14n + 2 = 72 → n = 5', 'C₅H₁₂ (пентан ба түүний изомерууд)'],
            en: ['14n + 2 = 72 → n = 5', 'C₅H₁₂ (pentane and its isomers)']
          }
        }
      }
    ]
  }
];

// The guide's sections that cover a topic, for the links from a problem or a lesson
export const guideSectionsFor = (topics: TopicId[]): GuideSection[] => GUIDE.filter(s => s.topics.some(t => topics.includes(t)));
