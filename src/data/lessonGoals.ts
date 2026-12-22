import type { Bi } from './statesLessons';

// The aim, objectives and success criteria of a lesson, linked to one another, to the syllabus and to the lesson's own work,
// so a student can plan, follow and judge their own learning:
//  - aim: why the lesson matters, in a sentence or two (the lesson's big question)
//  - objectives: 2–4 "I can" statements. Each names its syllabus statements (the ids lib/selfCheck rates, so the rating in the
//    lesson and the chapter's self-check are one), the success criterion the student checks their work against, the steps
//    that teach it, and the questions that check it.
// A lesson with no entry here shows its objective sentence as before.
export interface LessonObjective {
  can: Bi; // "Би … чадна" / "I can …"
  los: string[]; // syllabus statements, e.g. '2.2.1'
  success: Bi; // what the student does to show the objective is reached
  steps: number[]; // the 0-based steps that teach it
  quick?: boolean; // checked in the quick check (step 3)
  practice?: number[]; // the 0-based practice questions that check it (step 4)
  exit: number[]; // the 0-based exit-ticket questions that check it (step 5)
  extended?: boolean; // an Extended (Supplement) objective
}

export interface LessonGoals {
  aim: Bi;
  objectives: LessonObjective[];
}

const bi = (mn: string, en: string): Bi => ({ mn, en });

export const LESSON_GOALS: Record<string, LessonGoals> = {
  // IGCSE 0620 chapter 2, lesson 1: atomic structure and isotopes (syllabus 2.2.1–2.2.4, 2.3.1–2.3.4)
  'ig2-1': {
    aim: bi(
      'Бүх атом протон, нейтрон, электрон гэсэн ижил гурван бөөмөөс тогтдог атлаа элемент бүр яагаад өөр байдгийг ойлгох. Энэ нь электрон тохиргоо, химийн холбоо, урвалыг ойлгох суурь болно.',
      'Understand why every element is different although all atoms are made of the same three particles: protons, neutrons and electrons. This is the base for electronic configuration, bonding and reactions.'
    ),
    objectives: [
      {
        can: bi(
          'Атомын бүтцийг тайлбарлаж, протон, нейтрон, электроны харьцангуй масс, цэнэг, байрлалыг хэлж чадна.',
          'I can describe the atom and state the relative mass, charge and position of a proton, a neutron and an electron.'
        ),
        los: ['2.2.1', '2.2.2'],
        success: bi('Хүснэгт 2.1-ийн 9 нүдийг (масс, цэнэг, байрлал) тусламжгүй бөглөнө.', 'I fill the 9 cells of Table 2.1 (mass, charge, position) without help.'),
        steps: [1],
        quick: true,
        practice: [0],
        exit: []
      },
      {
        can: bi(
          'Атом ба ионы тэмдэгтээс (жишээ нь ¹²₆C, ³⁵₁₇Cl⁻) протон, нейтрон, электроны тоог олж чадна.',
          'I can work out the numbers of protons, neutrons and electrons from the symbol of an atom or ion (for example ¹²₆C, ³⁵₁₇Cl⁻).'
        ),
        los: ['2.2.3', '2.2.4', '2.3.2'],
        success: bi(
          '3-р алхмын 5 мөрийг (K, F⁻, Al³⁺, S²⁻, Ca²⁺) тусламжгүй бөглөж, хариутай тулгахад бүгд зөв байна.',
          'I fill the 5 rows of step 3 (K, F⁻, Al³⁺, S²⁻, Ca²⁺) without help, and all of them match the answers.'
        ),
        steps: [1, 2],
        quick: true,
        practice: [1],
        exit: [0, 2]
      },
      {
        can: bi('Изотопыг тодорхойлж, өгөгдсөн атомуудаас изотопыг ялгаж чадна.', 'I can define isotopes and pick out the isotopes in a set of atoms.'),
        los: ['2.3.1'],
        success: bi(
          'Хоёр атом изотоп эсэхийг протон, нейтроны тоогоор нь шалгаж, нэг өгүүлбэрээр тайлбарлана.',
          'I check whether two atoms are isotopes from their numbers of protons and neutrons, and explain it in one sentence.'
        ),
        steps: [3],
        exit: [1]
      },
      {
        can: bi(
          'Изотопууд яагаад ижил химийн шинжтэйг тайлбарлаж, харьцангуй атом массыг (Ar) бодож чадна.',
          'I can explain why isotopes have the same chemical properties, and calculate relative atomic mass (Ar).'
        ),
        los: ['2.3.3', '2.3.4'],
        success: bi(
          'Изотопын масс, эзлэх хувиас Ar-ийг 0.1 хүртэл нарийвчлалтай бодож, ижил химийн шинжийг электрон тохиргоогоор тайлбарлана.',
          'I calculate Ar to 0.1 from the isotope masses and abundances, and explain the same chemical properties by the electronic configuration.'
        ),
        steps: [3],
        practice: [2],
        exit: [3, 4],
        extended: true
      }
    ]
  }
};
