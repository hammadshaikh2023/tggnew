/**
 * The Great Garden School OS - Homework Submission Seed Dataset (Phase 9B)
 * Rich, production-grade test cases demonstrating the full submission lifecycle:
 * Drafts, On-Time Submissions, Late Submissions, Graded Submissions with Rubrics,
 * Resubmission Workflow (Attempt 1 -> Resubmission Requested -> Attempt 2),
 * Controlled Grade Corrections with Audit, and Medical/Administrative Exemptions.
 */

import { HomeworkSubmission } from '../types/homeworkSubmission';

export const SEED_HOMEWORK_SUBMISSIONS: HomeworkSubmission[] = [
  // ---------------------------------------------------------------------------
  // SUBMISSION 1: Lucas Lawrence (std_001) - Graded with Rubric (hw_bio_001)
  // ---------------------------------------------------------------------------
  {
    id: 'sub_bio_001_std001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    homeworkId: 'hw_bio_001',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    studentAdmissionNumber: 'ADM-2024-0012',
    studentRollNumber: '10-A-01',
    studentAvatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    classId: 'cls_10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors)',
    subjectId: 'sub_bio_adv',
    subjectName: 'Advanced Biology',
    subjectCode: 'BIO-201',

    currentAttempt: 1,
    status: 'graded',
    lateStatus: 'on_time',
    submittedAt: '2026-08-24T16:35:00.000Z',
    isDraft: false,

    attempts: [
      {
        id: 'att_sub1_1',
        submissionId: 'sub_bio_001_std001',
        attemptNumber: 1,
        submittedAt: '2026-08-24T16:35:00.000Z',
        status: 'graded',
        lateStatus: 'on_time',
        textAnswer:
          '### Cellular Energetics & Oxidative Phosphorylation Analysis\n\n' +
          '**1. Stoichiometry of ATP Yield:**\n' +
          '- Glycolysis: 2 net ATP + 2 NADH (~5 ATP)\n' +
          '- Pyruvate Oxidation: 2 NADH (~5 ATP)\n' +
          '- Citric Acid Cycle: 2 ATP/GTP + 6 NADH (~15 ATP) + 2 FADH2 (~3 ATP)\n' +
          '**Total theoretical net yield = 30 to 32 ATP per glucose molecule.**\n\n' +
          '**2. Chemiosmosis Mechanism:**\n' +
          'Protons are pumped across the inner mitochondrial membrane from matrix to intermembrane space via Complexes I, III, and IV. The resulting electrochemical gradient drives rotary catalysis in the F0-F1 ATP synthase complex.\n\n' +
          'Please see the attached PDF for full chemical reaction balance equations and hand-drawn diagram.',
        files: [
          {
            id: 'file_sub1_1',
            submissionId: 'sub_bio_001_std001',
            attemptNumber: 1,
            fileName: 'Lucas_Lawrence_Bio_Ch3_Krebs_Calculations.pdf',
            fileType: 'application/pdf',
            fileSize: 1420500,
            fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf',
            uploadedAt: '2026-08-24T16:30:10.000Z',
            mimeCategory: 'pdf',
          },
          {
            id: 'file_sub1_2',
            submissionId: 'sub_bio_001_std001',
            attemptNumber: 1,
            fileName: 'Mitochondrial_Chemiosmosis_Labeled_Diagram.png',
            fileType: 'image/png',
            fileSize: 890400,
            fileUrl: '/materials/lab_protocol_gel_electrophoresis.pdf',
            uploadedAt: '2026-08-24T16:32:45.000Z',
            mimeCategory: 'image',
          },
        ],
        links: [
          {
            id: 'link_sub1_1',
            url: 'https://biointeractive.org/lucas-diagram',
            title: 'Interactive 3D Simulation Snapshot',
            description: 'Rendered visualization of proton pumping through Complex IV.',
          },
        ],
        studentComment: 'Completed all chapter questions and checked stoichiometric ratios against Lehninger Principles of Biochemistry.',
      },
    ],

    latestReview: {
      id: 'rev_sub1_1',
      submissionId: 'sub_bio_001_std001',
      attemptNumber: 1,
      reviewerId: 'tch_001',
      reviewerName: 'Sarah Jenkins, M.Sc.',
      reviewerRole: 'teacher',
      reviewedAt: '2026-08-25T11:20:00.000Z',
      marksAwarded: 46,
      maxMarks: 50,
      percentage: 92,
      grade: 'A',
      isPassed: true,
      rubricSnapshot: {
        rubricId: 'rubric_bio_lab',
        rubricTitle: 'Science Lab & Analytical Report Rubric',
        totalScore: 19,
        maxScore: 20,
        scores: [
          {
            criterionId: 'crit_bio_1',
            criterionTitle: 'Theoretical Foundation & Scientific Accuracy',
            selectedLevelId: 'lvl_1_4',
            selectedLevelName: 'Exemplary',
            pointsAwarded: 5,
            maxPoints: 5,
            comment: 'Flawless calculation of the P/O ratios and chemiosmotic coupling.',
          },
          {
            criterionId: 'crit_bio_2',
            criterionTitle: 'Data Analysis, Calculations & Proofs',
            selectedLevelId: 'lvl_2_4',
            selectedLevelName: 'Exemplary',
            pointsAwarded: 5,
            maxPoints: 5,
            comment: 'Comprehensive mathematical proof with accurate units.',
          },
          {
            criterionId: 'crit_bio_3',
            criterionTitle: 'Diagrammatic Representation & Modeling',
            selectedLevelId: 'lvl_3_4',
            selectedLevelName: 'Exemplary',
            pointsAwarded: 5,
            maxPoints: 5,
            comment: 'Meticulous diagram with accurate labels for Cytochrome c and Ubiquinone.',
          },
          {
            criterionId: 'crit_bio_4',
            criterionTitle: 'Synthesis, Reflection & Critical Questions',
            selectedLevelId: 'lvl_4_3',
            selectedLevelName: 'Proficient',
            pointsAwarded: 4,
            maxPoints: 5,
            comment: 'Good synthesis; expand slightly on the role of Thermogenin uncoupling in brown adipose tissue.',
          },
        ],
      },
      feedback: {
        generalFeedback: 'Outstanding work Lucas! Your mathematical rigor and diagrammatic clarity are commendable for Grade 10 AP level.',
        strengths: 'Precise stoichiometric balancing, crystal-clear explanation of proton gradient mechanics, and exemplary diagram quality.',
        improvements: 'Deepen the physiological analysis of uncoupling proteins in mammalian thermoregulation.',
        nextSteps: 'Prepare to lead the discussion in Thursday lab seminar on mitochondrial disease genetics.',
      },
      privateNotes: 'Lucas demonstrates exceptional potential for the National Biology Olympiad. Consider recommending him for advanced honors research track.',
      status: 'graded',
    },
    reviewHistory: [],

    finalMarks: 46,
    finalPercentage: 92,
    finalGrade: 'A',
    gradedAt: '2026-08-25T11:20:00.000Z',
    gradeCorrections: [],

    referenceCode: 'SUB-TGG-2026-0842-10A-01',
    createdAt: '2026-08-22T10:00:00.000Z',
    updatedAt: '2026-08-25T11:20:00.000Z',
  },

  // ---------------------------------------------------------------------------
  // SUBMISSION 2: Maya Lin (std_002) - Resubmission in Progress (hw_bio_001)
  // Attempt 1 was reviewed -> Resubmission Requested -> Attempt 2 Submitted
  // ---------------------------------------------------------------------------
  {
    id: 'sub_bio_001_std002',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    homeworkId: 'hw_bio_001',
    studentId: 'std_002',
    studentName: 'Maya Lin',
    studentAdmissionNumber: 'ADM-2024-0018',
    studentRollNumber: '10-A-02',
    studentAvatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    classId: 'cls_10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors)',
    subjectId: 'sub_bio_adv',
    subjectName: 'Advanced Biology',
    subjectCode: 'BIO-201',

    currentAttempt: 2,
    status: 'submitted', // Attempt 2 submitted, awaiting teacher review
    lateStatus: 'on_time',
    submittedAt: '2026-08-26T14:15:00.000Z',
    isDraft: false,

    attempts: [
      {
        id: 'att_sub2_1',
        submissionId: 'sub_bio_001_std002',
        attemptNumber: 1,
        submittedAt: '2026-08-23T18:00:00.000Z',
        status: 'resubmission_requested',
        lateStatus: 'on_time',
        textAnswer: 'Submitted my initial answers for questions 1-3. Left question 4 incomplete due to missing lab reference.',
        files: [
          {
            id: 'file_sub2_1',
            submissionId: 'sub_bio_001_std002',
            attemptNumber: 1,
            fileName: 'Maya_Lin_Biology_Draft_Answers.pdf',
            fileType: 'application/pdf',
            fileSize: 840000,
            fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf',
            uploadedAt: '2026-08-23T17:55:00.000Z',
            mimeCategory: 'pdf',
          },
        ],
        links: [],
        studentComment: 'Need clarification on the ATP synthase c-ring stoichiometry.',
      },
      {
        id: 'att_sub2_2',
        submissionId: 'sub_bio_001_std002',
        attemptNumber: 2,
        submittedAt: '2026-08-26T14:15:00.000Z',
        status: 'submitted',
        lateStatus: 'on_time',
        textAnswer:
          '### Resubmitted Homework - Full Calculations & Completed Question 4\n\n' +
          'I have recalculated the proton gradient using the Nernst equation model and added the missing FADH2 vs NADH oxidation energy delta. The diagram now clearly marks the intermembrane space and matrix pH disparity (pH 7.0 vs pH 7.8).\n\n' +
          'All four questions from pages 142-146 are now fully answered.',
        files: [
          {
            id: 'file_sub2_2',
            submissionId: 'sub_bio_001_std002',
            attemptNumber: 2,
            fileName: 'Maya_Lin_Resubmission_Complete_Respiration_Ch3.pdf',
            fileType: 'application/pdf',
            fileSize: 1750200,
            fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf',
            uploadedAt: '2026-08-26T14:10:00.000Z',
            mimeCategory: 'pdf',
          },
          {
            id: 'file_sub2_3',
            submissionId: 'sub_bio_001_std002',
            attemptNumber: 2,
            fileName: 'Updated_Complex_IV_Proton_Map.png',
            fileType: 'image/png',
            fileSize: 920000,
            fileUrl: '/materials/lab_protocol_gel_electrophoresis.pdf',
            uploadedAt: '2026-08-26T14:12:00.000Z',
            mimeCategory: 'image',
          },
        ],
        links: [],
        studentComment: 'Thank you for the detailed feedback on Attempt 1. I have incorporated all corrections.',
      },
    ],

    latestReview: {
      id: 'rev_sub2_1',
      submissionId: 'sub_bio_001_std002',
      attemptNumber: 1,
      reviewerId: 'tch_001',
      reviewerName: 'Sarah Jenkins, M.Sc.',
      reviewerRole: 'teacher',
      reviewedAt: '2026-08-24T10:00:00.000Z',
      marksAwarded: 28,
      maxMarks: 50,
      percentage: 56,
      grade: 'D',
      isPassed: true,
      feedback: {
        generalFeedback: 'Maya, your work on Questions 1 and 2 shows good effort, but Question 4 (membrane electrochemistry) was omitted entirely.',
        strengths: 'Accurate description of Glycolytic pathway enzymes.',
        improvements: 'Complete Question 4 regarding proton gradient formation and submit the required labeled diagrams.',
        nextSteps: 'Review the chapter 3 summary video and submit Attempt 2 before August 27th.',
      },
      privateNotes: 'Maya is capable of A-grade work but rushed the submission. Giving opportunity for full resubmission.',
      status: 'resubmission_requested',
      resubmissionDetails: {
        reason: 'Missing critical synthesis question 4 and membrane electron transport diagram.',
        instructions: 'Complete Question 4 on page 146 and include the full labeled diagram of the ETC.',
        newDeadline: '2026-08-27T23:59:00.000Z',
      },
    },
    reviewHistory: [],

    gradeCorrections: [],
    referenceCode: 'SUB-TGG-2026-0842-10A-02',
    createdAt: '2026-08-23T17:00:00.000Z',
    updatedAt: '2026-08-26T14:15:00.000Z',
  },

  // ---------------------------------------------------------------------------
  // SUBMISSION 3: James Wilson (std_003) - Submitted Late (hw_bio_001)
  // ---------------------------------------------------------------------------
  {
    id: 'sub_bio_001_std003',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    homeworkId: 'hw_bio_001',
    studentId: 'std_003',
    studentName: 'James Wilson',
    studentAdmissionNumber: 'ADM-2024-0025',
    studentRollNumber: '10-A-03',
    studentAvatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    classId: 'cls_10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors)',
    subjectId: 'sub_bio_adv',
    subjectName: 'Advanced Biology',
    subjectCode: 'BIO-201',

    currentAttempt: 1,
    status: 'late',
    lateStatus: 'late',
    submittedAt: '2026-08-26T00:38:00.000Z', // 39 mins past 23:59 due cutoff
    isDraft: false,

    attempts: [
      {
        id: 'att_sub3_1',
        submissionId: 'sub_bio_001_std003',
        attemptNumber: 1,
        submittedAt: '2026-08-26T00:38:00.000Z',
        status: 'late',
        lateStatus: 'late',
        minutesLate: 39,
        textAnswer:
          'Here is my completed homework for the Krebs Cycle and ETC.\n\n' +
          'Summary: 1 mole of glucose yields 10 NADH, 2 FADH2, and 4 ATP via substrate-level and oxidative phosphorylation. Detailed steps are written in the scan.',
        files: [
          {
            id: 'file_sub3_1',
            submissionId: 'sub_bio_001_std003',
            attemptNumber: 1,
            fileName: 'James_Wilson_Cellular_Respiration_Scan.pdf',
            fileType: 'application/pdf',
            fileSize: 2150000,
            fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf',
            uploadedAt: '2026-08-26T00:35:00.000Z',
            mimeCategory: 'pdf',
          },
        ],
        links: [],
        studentComment: 'Apologies for submitting 39 minutes late. Had home internet connectivity issues earlier this evening.',
      },
    ],

    reviewHistory: [],
    gradeCorrections: [],
    referenceCode: 'SUB-TGG-2026-0842-10A-03',
    createdAt: '2026-08-25T22:00:00.000Z',
    updatedAt: '2026-08-26T00:38:00.000Z',
  },

  // ---------------------------------------------------------------------------
  // SUBMISSION 4: Ethan Hunt (std_004) - Draft in Progress (hw_bio_001)
  // ---------------------------------------------------------------------------
  {
    id: 'sub_bio_001_std004',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    homeworkId: 'hw_bio_001',
    studentId: 'std_004',
    studentName: 'Ethan Hunt',
    studentAdmissionNumber: 'ADM-2024-0031',
    studentRollNumber: '10-A-04',
    studentAvatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    classId: 'cls_10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors)',
    subjectId: 'sub_bio_adv',
    subjectName: 'Advanced Biology',
    subjectCode: 'BIO-201',

    currentAttempt: 0,
    status: 'draft',
    isDraft: true,

    draftContent: {
      textAnswer: 'Working on ATP synthase rotation mechanics and Pyruvate Dehydrogenase complex reactions...',
      files: [
        {
          id: 'file_sub4_draft1',
          submissionId: 'sub_bio_001_std004',
          attemptNumber: 0,
          fileName: 'Ethan_Hunt_Draft_Worksheet_Notes.pdf',
          fileType: 'application/pdf',
          fileSize: 450000,
          fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf',
          uploadedAt: '2026-08-25T14:20:00.000Z',
          mimeCategory: 'pdf',
        },
      ],
      links: [
        {
          id: 'link_sub4_1',
          url: 'https://khanacademy.org/respiration-notes',
          title: 'Notes Reference',
        },
      ],
      studentComment: 'Saved draft; finishing final question calculations.',
      lastSavedAt: '2026-08-25T14:30:00.000Z',
    },

    attempts: [],
    reviewHistory: [],
    gradeCorrections: [],
    referenceCode: 'SUB-TGG-2026-0842-10A-04',
    createdAt: '2026-08-24T11:00:00.000Z',
    updatedAt: '2026-08-25T14:30:00.000Z',
  },

  // ---------------------------------------------------------------------------
  // SUBMISSION 5: Sophia Chen (std_005) - Excused / Medical Exemption (hw_bio_001)
  // ---------------------------------------------------------------------------
  {
    id: 'sub_bio_001_std005',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    homeworkId: 'hw_bio_001',
    studentId: 'std_005',
    studentName: 'Sophia Chen',
    studentAdmissionNumber: 'ADM-2024-0042',
    studentRollNumber: '10-A-05',
    studentAvatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    classId: 'cls_10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors)',
    subjectId: 'sub_bio_adv',
    subjectName: 'Advanced Biology',
    subjectCode: 'BIO-201',

    currentAttempt: 0,
    status: 'excused',
    isDraft: false,
    attempts: [],
    reviewHistory: [],
    gradeCorrections: [],

    exemption: {
      id: 'exm_bio_001',
      studentId: 'std_005',
      homeworkId: 'hw_bio_001',
      type: 'excused',
      reason: 'Excused due to medically documented hospital stay with concussion protocol from Campus Health Clinic.',
      grantedById: 'tch_001',
      grantedByName: 'Sarah Jenkins, M.Sc.',
      grantedAt: '2026-08-24T08:30:00.000Z',
    },

    referenceCode: 'SUB-TGG-2026-0842-10A-05',
    createdAt: '2026-08-24T08:30:00.000Z',
    updatedAt: '2026-08-24T08:30:00.000Z',
  },

  // ---------------------------------------------------------------------------
  // SUBMISSION 6: Noah Clark (std_006) - Graded with Controlled Grade Correction (hw_bio_001)
  // ---------------------------------------------------------------------------
  {
    id: 'sub_bio_001_std006',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    homeworkId: 'hw_bio_001',
    studentId: 'std_006',
    studentName: 'Noah Clark',
    studentAdmissionNumber: 'ADM-2024-0048',
    studentRollNumber: '10-A-06',
    studentAvatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    classId: 'cls_10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors)',
    subjectId: 'sub_bio_adv',
    subjectName: 'Advanced Biology',
    subjectCode: 'BIO-201',

    currentAttempt: 1,
    status: 'graded',
    lateStatus: 'on_time',
    submittedAt: '2026-08-25T15:10:00.000Z',
    isDraft: false,

    attempts: [
      {
        id: 'att_sub6_1',
        submissionId: 'sub_bio_001_std006',
        attemptNumber: 1,
        submittedAt: '2026-08-25T15:10:00.000Z',
        status: 'graded',
        lateStatus: 'on_time',
        textAnswer: 'Attached my homework report on cellular respiration with all calculations.',
        files: [
          {
            id: 'file_sub6_1',
            submissionId: 'sub_bio_001_std006',
            attemptNumber: 1,
            fileName: 'Noah_Clark_Bio_Respiration_HW.pdf',
            fileType: 'application/pdf',
            fileSize: 1100000,
            fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf',
            uploadedAt: '2026-08-25T15:05:00.000Z',
            mimeCategory: 'pdf',
          },
        ],
        links: [],
      },
    ],

    latestReview: {
      id: 'rev_sub6_1',
      submissionId: 'sub_bio_001_std006',
      attemptNumber: 1,
      reviewerId: 'tch_001',
      reviewerName: 'Sarah Jenkins, M.Sc.',
      reviewerRole: 'teacher',
      reviewedAt: '2026-08-26T09:00:00.000Z',
      marksAwarded: 44,
      maxMarks: 50,
      percentage: 88,
      grade: 'B+',
      isPassed: true,
      feedback: {
        generalFeedback: 'Solid submission Noah. Corrected Question 3 calculation steps after review.',
        strengths: 'Clear explanation of Complex I to IV electron flow.',
        improvements: 'Ensure dimensional units (kJ/mol) are consistently included in all thermodynamics equations.',
      },
      status: 'graded',
    },
    reviewHistory: [],

    finalMarks: 44,
    finalPercentage: 88,
    finalGrade: 'B+',
    gradedAt: '2026-08-26T09:00:00.000Z',

    gradeCorrections: [
      {
        id: 'gcorr_001',
        oldMarks: 38,
        newMarks: 44,
        oldGrade: 'B-',
        newGrade: 'B+',
        reason: 'Re-evaluated Question 3 intermediate thermodynamic enthalpy calculations per student appeal and rubrics.',
        changedById: 'tch_001',
        changedByName: 'Sarah Jenkins, M.Sc.',
        timestamp: '2026-08-26T14:30:00.000Z',
      },
    ],

    referenceCode: 'SUB-TGG-2026-0842-10A-06',
    createdAt: '2026-08-25T14:00:00.000Z',
    updatedAt: '2026-08-26T14:30:00.000Z',
  },

  // ---------------------------------------------------------------------------
  // SUBMISSION 7: Lucas Lawrence (std_001) - Submitted (hw_chem_001)
  // ---------------------------------------------------------------------------
  {
    id: 'sub_chem_001_std001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    homeworkId: 'hw_chem_001',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    studentAdmissionNumber: 'ADM-2024-0012',
    studentRollNumber: '10-A-01',
    studentAvatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    classId: 'cls_10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors)',
    subjectId: 'sub_chem_adv',
    subjectName: 'Honors Chemistry',
    subjectCode: 'CHEM-101',

    currentAttempt: 1,
    status: 'submitted',
    lateStatus: 'on_time',
    submittedAt: '2026-08-25T11:00:00.000Z',
    isDraft: false,

    attempts: [
      {
        id: 'att_sub_chem1_1',
        submissionId: 'sub_chem_001_std001',
        attemptNumber: 1,
        submittedAt: '2026-08-25T11:00:00.000Z',
        status: 'submitted',
        lateStatus: 'on_time',
        textAnswer: 'Completed the stoichiometry problem sets for limiting reactants and percent yield in Haber-Bosch ammonia synthesis.',
        files: [
          {
            id: 'file_chem_sub1_1',
            submissionId: 'sub_chem_001_std001',
            attemptNumber: 1,
            fileName: 'Lucas_Lawrence_Chemistry_Stoichiometry.pdf',
            fileType: 'application/pdf',
            fileSize: 980000,
            fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf',
            uploadedAt: '2026-08-25T10:55:00.000Z',
            mimeCategory: 'pdf',
          },
        ],
        links: [],
      },
    ],

    reviewHistory: [],
    gradeCorrections: [],
    referenceCode: 'SUB-TGG-2026-0850-10A-01',
    createdAt: '2026-08-25T10:00:00.000Z',
    updatedAt: '2026-08-25T11:00:00.000Z',
  },

  // ---------------------------------------------------------------------------
  // SUBMISSION 8: Lucas Lawrence (std_001) - Graded (hw_lit_001)
  // ---------------------------------------------------------------------------
  {
    id: 'sub_lit_001_std001',
    organizationId: 'org_the_great_garden',
    campusId: 'campus_tgg_main',
    academicYearId: 'ay_2026_2027',
    homeworkId: 'hw_lit_001',
    studentId: 'std_001',
    studentName: 'Lucas Lawrence',
    studentAdmissionNumber: 'ADM-2024-0012',
    studentRollNumber: '10-A-01',
    studentAvatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    classId: 'cls_10',
    className: 'Grade 10',
    sectionId: 'sec_10a',
    sectionName: 'Section 10-A (Honors)',
    subjectId: 'sub_eng_lit',
    subjectName: 'World Literature & Composition',
    subjectCode: 'ENG-101',

    currentAttempt: 1,
    status: 'graded',
    lateStatus: 'on_time',
    submittedAt: '2026-08-20T17:20:00.000Z',
    isDraft: false,

    attempts: [
      {
        id: 'att_sub_lit1_1',
        submissionId: 'sub_lit_001_std001',
        attemptNumber: 1,
        submittedAt: '2026-08-20T17:20:00.000Z',
        status: 'graded',
        lateStatus: 'on_time',
        textAnswer:
          '### Essay: Motif of Light and Darkness in Macbeth\n\n' +
          'Shakespeare employs chiaroscuro imagery throughout Macbeth to delineate moral degeneration and psychological fracture. Lady Macbeth\'s invocation of "thick night" in Act 1, Scene 5 directly establishes darkness as the active accomplice to regicide...',
        files: [
          {
            id: 'file_lit_sub1_1',
            submissionId: 'sub_lit_001_std001',
            attemptNumber: 1,
            fileName: 'Lucas_Lawrence_Macbeth_Light_Darkness_Essay.pdf',
            fileType: 'application/pdf',
            fileSize: 620000,
            fileUrl: '/materials/biology_unit_1_cellular_respiration.pdf',
            uploadedAt: '2026-08-20T17:15:00.000Z',
            mimeCategory: 'pdf',
          },
        ],
        links: [],
      },
    ],

    latestReview: {
      id: 'rev_sub_lit1_1',
      submissionId: 'sub_lit_001_std001',
      attemptNumber: 1,
      reviewerId: 'tch_002',
      reviewerName: 'Marcus Vance, M.Ed.',
      reviewerRole: 'teacher',
      reviewedAt: '2026-08-22T14:00:00.000Z',
      marksAwarded: 95,
      maxMarks: 100,
      percentage: 95,
      grade: 'A',
      isPassed: true,
      feedback: {
        generalFeedback: 'Brilliant essay Lucas! Your analysis of the banquet scene chiaroscuro is mature and incisive.',
        strengths: 'Compelling thesis statement and seamless integration of Act 1 and Act 3 textual citations.',
        improvements: 'Explore the soliloquy in Act 5 Scene 5 ("Out, out, brief candle!") slightly further.',
        nextSteps: 'Submit this essay to the school literary journal!',
      },
      privateNotes: 'Excellent prose styling. Candidate for AP Literature next year.',
      status: 'graded',
    },
    reviewHistory: [],

    finalMarks: 95,
    finalPercentage: 95,
    finalGrade: 'A',
    gradedAt: '2026-08-22T14:00:00.000Z',
    gradeCorrections: [],

    referenceCode: 'SUB-TGG-2026-0830-10A-01',
    createdAt: '2026-08-19T10:00:00.000Z',
    updatedAt: '2026-08-22T14:00:00.000Z',
  },
];
