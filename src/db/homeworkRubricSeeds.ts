/**
 * The Great Garden School OS - Homework Rubric Seed Catalog
 * Standard criterion rubrics for accurate and objective multi-dimensional evaluations.
 */

import { HomeworkRubric } from '../types/homeworkSubmission';

export const SEED_HOMEWORK_RUBRICS: HomeworkRubric[] = [
  {
    id: 'rubric_bio_lab',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    title: 'Science Lab & Analytical Report Rubric',
    description: '4-tier analytical rubric for assessing lab methodology, calculations, data interpretation, and scientific rigor.',
    subjectId: 'sub_bio_adv',
    subjectName: 'Advanced Biology',
    totalMaxPoints: 20,
    createdAt: '2026-08-10T08:00:00.000Z',
    updatedAt: '2026-08-10T08:00:00.000Z',
    criteria: [
      {
        id: 'crit_bio_1',
        title: 'Theoretical Foundation & Scientific Accuracy',
        description: 'Demonstrates deep understanding of biochemical pathways, stoichiometry, and accurate terminology.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_1_4', name: 'Exemplary', points: 5, description: 'Flawless biochemical reasoning with complete stoichiometric balancing and correct enzyme kinetics.' },
          { id: 'lvl_1_3', name: 'Proficient', points: 4, description: 'Accurate scientific concepts with minor computational or nomenclature omissions.' },
          { id: 'lvl_1_2', name: 'Developing', points: 3, description: 'Basic conceptual understanding present; some misidentifications in carrier molecules.' },
          { id: 'lvl_1_1', name: 'Novice', points: 1, description: 'Substantial scientific errors and misconceptions in metabolic pathways.' },
        ],
      },
      {
        id: 'crit_bio_2',
        title: 'Data Analysis, Calculations & Proofs',
        description: 'Mathematical proofs of ATP yields, proton concentration gradients, and quantitative reasoning.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_2_4', name: 'Exemplary', points: 5, description: 'Comprehensive mathematical proof with correct units, steps, and energy balance.' },
          { id: 'lvl_2_3', name: 'Proficient', points: 4, description: 'Correct calculations with minor formatting or intermediate step omissions.' },
          { id: 'lvl_2_2', name: 'Developing', points: 3, description: 'Calculations attempted with partial arithmetic or dimensional analysis errors.' },
          { id: 'lvl_2_1', name: 'Novice', points: 1, description: 'Incomplete or unverified calculations lacking methodological steps.' },
        ],
      },
      {
        id: 'crit_bio_3',
        title: 'Diagrammatic Representation & Modeling',
        description: 'Clarity, accuracy, and detailed labeling of mitochondrial membrane structures and electron carriers.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_3_4', name: 'Exemplary', points: 5, description: 'Meticulously labeled high-resolution diagrams depicting Complexes I-IV, Cytochrome c, and ATP synthase.' },
          { id: 'lvl_3_3', name: 'Proficient', points: 4, description: 'Clear diagrams with standard labels; minor omissions in cofactors.' },
          { id: 'lvl_3_2', name: 'Developing', points: 3, description: 'Diagrams present but lacking orientation, scale, or clear directional flow.' },
          { id: 'lvl_3_1', name: 'Novice', points: 1, description: 'Missing diagrams or illegible sketches with incorrect structural anatomy.' },
        ],
      },
      {
        id: 'crit_bio_4',
        title: 'Synthesis, Reflection & Critical Questions',
        description: 'Depth of response to open-ended synthesis questions and application to cellular pathology.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_4_4', name: 'Exemplary', points: 5, description: 'Insightful synthesis connecting respiratory inhibitors (e.g. Cyanide, Oligomycin) to physiological outcomes.' },
          { id: 'lvl_4_3', name: 'Proficient', points: 4, description: 'Solid answers answering all questions with sound scientific justifications.' },
          { id: 'lvl_4_2', name: 'Developing', points: 3, description: 'Brief or superficial answers lacking supporting evidence.' },
          { id: 'lvl_4_1', name: 'Novice', points: 1, description: 'Incomplete synthesis questions left blank or unsupported.' },
        ],
      },
    ],
  },
  {
    id: 'rubric_lit_essay',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    title: 'Literary Analysis & Argumentative Essay Rubric',
    description: 'Evaluates thesis clarity, textual citations, analytical depth, and compositional voice.',
    subjectId: 'sub_eng_lit',
    subjectName: 'World Literature & Composition',
    totalMaxPoints: 20,
    createdAt: '2026-08-10T08:00:00.000Z',
    updatedAt: '2026-08-10T08:00:00.000Z',
    criteria: [
      {
        id: 'crit_lit_1',
        title: 'Thesis Statement & Critical Claim',
        description: 'Formulates a nuanced, defensible, and provocative central thesis.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_lit1_4', name: 'Mastery', points: 5, description: 'Sophisticated, arguable thesis establishing an original interpretive framework.' },
          { id: 'lvl_lit1_3', name: 'Proficient', points: 4, description: 'Clear thesis addressing the prompt with solid argumentative focus.' },
          { id: 'lvl_lit1_2', name: 'Basic', points: 3, description: 'Broad or somewhat obvious thesis statement.' },
          { id: 'lvl_lit1_1', name: 'Emerging', points: 1, description: 'Missing or purely descriptive thesis without analytical claim.' },
        ],
      },
      {
        id: 'crit_lit_2',
        title: 'Textual Evidence & Citation Analysis',
        description: 'Integrates primary text quotations smoothly with close-reading scrutiny.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_lit2_4', name: 'Mastery', points: 5, description: 'Seamlessly embedded evidence with deep analysis of metaphor, subtext, and tone.' },
          { id: 'lvl_lit2_3', name: 'Proficient', points: 4, description: 'Relevant quotations supporting all main body arguments.' },
          { id: 'lvl_lit2_2', name: 'Basic', points: 3, description: 'Quotations dropped without adequate contextual explanation.' },
          { id: 'lvl_lit2_1', name: 'Emerging', points: 1, description: 'Insufficient textual citations or inaccurate references.' },
        ],
      },
      {
        id: 'crit_lit_3',
        title: 'Structure, Transitions & Cohesion',
        description: 'Logical organization with organic transitions between analytical paragraphs.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_lit3_4', name: 'Mastery', points: 5, description: 'Compelling rhetorical flow with purposeful paragraph progression.' },
          { id: 'lvl_lit3_3', name: 'Proficient', points: 4, description: 'Clear beginning, middle, and end with logical transitions.' },
          { id: 'lvl_lit3_2', name: 'Basic', points: 3, description: 'Somewhat mechanical structure with repetitive transition words.' },
          { id: 'lvl_lit3_1', name: 'Emerging', points: 1, description: 'Disorganized essay lacking clear thematic direction.' },
        ],
      },
      {
        id: 'crit_lit_4',
        title: 'Grammar, Style & Academic Voice',
        description: 'Precision in vocabulary, sentence variety, and adherence to MLA/APA style.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_lit4_4', name: 'Mastery', points: 5, description: 'Expressive, mature vocabulary with varied syntax and immaculate formatting.' },
          { id: 'lvl_lit4_3', name: 'Proficient', points: 4, description: 'Strong writing with minimal grammatical or punctuation slips.' },
          { id: 'lvl_lit4_2', name: 'Basic', points: 3, description: 'Several grammatical errors that occasionally impede readability.' },
          { id: 'lvl_lit4_1', name: 'Emerging', points: 1, description: 'Frequent syntax, tense, and mechanics issues throughout.' },
        ],
      },
    ],
  },
  {
    id: 'rubric_math_proof',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    title: 'Mathematics Problem Solving & Proof Rubric',
    description: 'Assesses conceptual understanding, algebraic precision, strategy selection, and clear notation.',
    subjectId: 'sub_math_adv',
    subjectName: 'Pure Mathematics & Calculus',
    totalMaxPoints: 20,
    createdAt: '2026-08-10T08:00:00.000Z',
    updatedAt: '2026-08-10T08:00:00.000Z',
    criteria: [
      {
        id: 'crit_math_1',
        title: 'Conceptual Understanding',
        description: 'Correct identification and application of mathematical theorems and definitions.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_m1_4', name: 'Mastery', points: 5, description: 'Complete mastery of underlying theorems with elegant application.' },
          { id: 'lvl_m1_3', name: 'Proficient', points: 4, description: 'Solid conceptual understanding of core theorems with minor gaps.' },
          { id: 'lvl_m1_2', name: 'Basic', points: 3, description: 'Partial grasp of concepts; applied incorrect formula in one problem.' },
          { id: 'lvl_m1_1', name: 'Emerging', points: 1, description: 'Major conceptual misunderstanding of core topics.' },
        ],
      },
      {
        id: 'crit_math_2',
        title: 'Procedural & Algebraic Accuracy',
        description: 'Precision in symbolic manipulation, differentiation/integration, and arithmetic calculations.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_m2_4', name: 'Mastery', points: 5, description: 'Zero calculation or sign errors across all problems.' },
          { id: 'lvl_m2_3', name: 'Proficient', points: 4, description: 'Minor arithmetic slip that did not compromise the overarching method.' },
          { id: 'lvl_m2_2', name: 'Basic', points: 3, description: 'Multiple algebraic errors affecting final numeric answers.' },
          { id: 'lvl_m2_1', name: 'Emerging', points: 1, description: 'Pervasive algebraic errors.' },
        ],
      },
      {
        id: 'crit_math_3',
        title: 'Problem-Solving Strategy & Rigor',
        description: 'Selection of optimal problem-solving pathways and comprehensive proof argumentation.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_m3_4', name: 'Mastery', points: 5, description: 'Highly efficient, insightful solution path with complete logical justification.' },
          { id: 'lvl_m3_3', name: 'Proficient', points: 4, description: 'Standard, viable strategy with clear intermediate steps.' },
          { id: 'lvl_m3_2', name: 'Basic', points: 3, description: 'Attempted valid strategy but stalled before arriving at conclusion.' },
          { id: 'lvl_m3_1', name: 'Emerging', points: 1, description: 'Incorrect or disjointed strategy.' },
        ],
      },
      {
        id: 'crit_math_4',
        title: 'Notation & Formal Presentation',
        description: 'Clear notation, standard mathematical symbols, labeled graphs, and structured layout.',
        maxPoints: 5,
        levels: [
          { id: 'lvl_m4_4', name: 'Mastery', points: 5, description: 'Exemplary mathematical handwriting/typesetting with standard notation throughout.' },
          { id: 'lvl_m4_3', name: 'Proficient', points: 4, description: 'Well organized work that is easy to follow.' },
          { id: 'lvl_m4_2', name: 'Basic', points: 3, description: 'Disorganized steps requiring effort to trace line of reasoning.' },
          { id: 'lvl_m4_1', name: 'Emerging', points: 1, description: 'Unreadable or unformatted scratch notes.' },
        ],
      },
    ],
  },
];
