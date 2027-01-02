import type {
  AppSetting,
  BioTrackData,
  Course,
  Deadline,
  Habit,
  Internship,
  Paper,
  Project,
  ProjectTask,
  ProjectTaskType,
  RoadmapPriority,
  RoadmapTask,
  Scholarship,
  Skill,
  Subject,
  University,
} from "@/types/biotrack";
import { createId, nowIso } from "@/lib/utils";
import { DEFAULT_SCALE } from "@/lib/academics";

export const SEED_VERSION = "2.0";

export const GRADING_SCALE_SEED = JSON.stringify(DEFAULT_SCALE);

const t = (
  title: string,
  month: string,
  week: number,
  track: string,
  priority: RoadmapPriority,
  hours: number,
  notes: string | null = null,
) => ({
  title,
  month,
  week,
  track,
  priority,
  estimated_hours: hours,
  status: "todo" as const,
  actual_hours: null,
  notes,
  recurring: "none" as const,
  custom: false,
});

const milestone = (title: string, month: string) => ({
  title,
  month,
  week: null,
  track: "milestone",
  priority: "medium" as const,
  estimated_hours: 12,
  status: "todo" as const,
  actual_hours: null,
  notes: "Degree milestone — break into weekly tasks when you reach this month.",
  recurring: "none" as const,
  custom: false,
});

// Exact preserved November 2026 – May 2027 weekly roadmap + June 2027 – May 2029 extension
// Note: As in original seedWorkspace(), seeded tasks start as "todo" so no unverified progress is fabricated.
export const SEED_ROADMAP_RAW = [
  // November 2026 — Semester 1, weeks 1–4
  t("Python fundamentals — variables, loops, functions", "2026-11", 1, "python", "high", 8),
  t("Linux basics — filesystem, navigation, permissions", "2026-11", 1, "linux", "high", 4),
  t("Cell Biology unit 1 revision and notes", "2026-11", 1, "academic", "medium", 3),
  t("Python data structures and file handling", "2026-11", 2, "python", "high", 6),
  t("Linux processes, pipes and text tools", "2026-11", 2, "linux", "medium", 4),
  t("Descriptive statistics in Python (pandas, numpy)", "2026-11", 2, "statistics", "high", 6),
  t("Git and GitHub — commits, branches, pull requests", "2026-11", 3, "tooling", "high", 5),
  t("Bash scripting basics and job control", "2026-11", 3, "linux", "medium", 4),
  t("Biochemistry practical record and calculations", "2026-11", 3, "academic", "medium", 3),
  t("Biopython — sequence objects and FASTA parsing", "2026-11", 4, "bioinformatics", "high", 7),
  t("NCBI databases and Entrez search strategies", "2026-11", 4, "bioinformatics", "high", 4),
  // December 2026 — weeks 5–8
  t("BLAST — local alignment, scoring and parameters", "2026-12", 5, "bioinformatics", "high", 6),
  t("R basics — vectors, data frames, factors", "2026-12", 5, "r", "high", 8),
  t("Semester 1 practical exams preparation", "2026-12", 5, "academic", "high", 10),
  t("R tidyverse — dplyr, tidyr and ggplot2", "2026-12", 6, "r", "high", 8),
  t("Probability distributions for biology", "2026-12", 6, "statistics", "high", 6),
  t("Multiple sequence alignment with Bio.Align", "2026-12", 7, "bioinformatics", "medium", 5),
  t("Semester 1 theory examinations", "2026-12", 7, "academic", "high", 15),
  t("DNA sequence analyser — first working script", "2026-12", 8, "projects", "high", 8),
  t("Revision week — consolidate notes and flashcards", "2026-12", 8, "review", "medium", 4),
  // January 2027 — weeks 9–12
  t("Phylogenetics basics — distance trees and bootstrap", "2027-01", 9, "bioinformatics", "medium", 6),
  t("Inferential statistics and hypothesis testing", "2027-01", 9, "statistics", "high", 7),
  t("Semester 2 begins — Microbial Genetics reading", "2027-01", 9, "academic", "medium", 3),
  t("Genomics fundamentals and genome assembly concepts", "2027-01", 10, "genomics", "high", 7),
  t("SQL basics for biological datasets", "2027-01", 10, "data", "medium", 5),
  t("NGS platforms and sequencing read formats", "2027-01", 11, "genomics", "high", 5),
  t("Genetics laboratory techniques record", "2027-01", 11, "academic", "medium", 4),
  t("Quality control — FastQC and Trimmomatic", "2027-01", 12, "genomics", "high", 6),
  // February 2027 — weeks 13–16
  t("RNA-seq pipeline concepts — alignment vs pseudo-alignment", "2027-02", 13, "transcriptomics", "high", 8),
  t("Linear algebra for bioinformatics", "2027-02", 13, "mathematics", "medium", 6),
  t("Differential expression with DESeq2", "2027-02", 14, "transcriptomics", "high", 8),
  t("Semester 2 mid-semester examinations", "2027-02", 14, "academic", "high", 8),
  t("Python for omics — pandas workflows", "2027-02", 15, "python", "high", 7),
  t("Literature habit — two papers per week with notes", "2027-02", 15, "research", "medium", 2),
  t("Data visualisation with seaborn and matplotlib", "2027-02", 16, "analytics", "medium", 5),
  // March 2027 — weeks 17–20
  t("Introduction to machine learning with scikit-learn", "2027-03", 17, "machine-learning", "high", 9),
  t("Structural bioinformatics — PDB and PyMOL", "2027-03", 17, "structural", "medium", 6),
  t("Classification, validation and cross-validation", "2027-03", 18, "machine-learning", "high", 7),
  t("Immunology unit revision", "2027-03", 18, "academic", "medium", 4),
  t("Protein structure prediction and AlphaFold overview", "2027-03", 19, "structural", "medium", 5),
  t("Summer 2027 outreach — CV, cover letter and 10 professor emails", "2027-03", 19, "career", "high", 8),
  t("Research paper annotation and gap notes", "2027-03", 20, "research", "medium", 3),
  // April 2027 — weeks 21–24
  t("Machine learning mini-project — disease classification", "2027-04", 21, "machine-learning", "high", 10),
  t("Semester 2 practical examinations", "2027-04", 21, "academic", "high", 6),
  t("Transcriptomics mini-project end to end", "2027-04", 22, "transcriptomics", "high", 10),
  t("IELTS diagnostic test and study plan", "2027-04", 22, "ielts", "high", 3),
  t("IELTS listening and reading strategy drills", "2027-04", 23, "ielts", "high", 6),
  t("Internship follow-ups and interview preparation", "2027-04", 23, "career", "high", 2),
  t("Semester 2 theory examinations", "2027-04", 24, "academic", "high", 15),
  // May 2027 — weeks 25–30
  t("IELTS writing task 1 and task 2 practice", "2027-05", 25, "ielts", "high", 8),
  t("Portfolio polish — three projects with full READMEs", "2027-05", 25, "projects", "high", 6),
  t("IELTS speaking mock and academic vocabulary", "2027-05", 26, "ielts", "high", 5),
  t("Summer 2027 research internship — onboarding and objectives", "2027-05", 26, "career", "high", 4),
  t("Full IELTS mock under timed conditions", "2027-05", 27, "ielts", "medium", 4),
  t("Write up internship research log and abstract", "2027-05", 30, "research", "high", 6),
  // Roadmap extension to graduation — June 2027 to May 2029
  milestone("Year 2 planning — Molecular Biology and Genetic Engineering", "2027-06"),
  milestone("Research internship 1 reflection and recommendation letter", "2027-07"),
  milestone("Semester 3 — advanced Python for bioinformatics", "2027-08"),
  milestone("Transcriptomics deep dive — single-cell RNA-seq concepts", "2027-09"),
  milestone("Statistics II — regression and mixed models", "2027-10"),
  milestone("Semester 3 examinations and CGPA checkpoint", "2027-11"),
  milestone("Project 4 — gene expression analysis dashboard", "2027-12"),
  milestone("Semester 4 — variant calling with GATK workflows", "2028-01"),
  milestone("Machine learning II — neural network foundations", "2028-02"),
  milestone("Summer 2028 outreach — 10 labs, CV v2 and SOP draft", "2028-03"),
  milestone("Semester 4 examinations", "2028-04"),
  milestone("Structural bioinformatics — molecular docking", "2028-05"),
  milestone("Research internship 2 — transcriptomics or ML", "2028-06"),
  milestone("Internship 2 research log and conference abstract", "2028-07"),
  milestone("Semester 5 — immunoinformatics and systems biology", "2028-08"),
  milestone("Research paper writing workshop and first submission", "2028-09"),
  milestone("Final-year project scoping and supervisor confirmation", "2028-10"),
  milestone("Semester 5 examinations", "2028-11"),
  milestone("Final-year research proposal draft", "2028-12"),
  milestone("Semester 6 — dissertation experiments", "2029-01"),
  milestone("Master's shortlist and document verification", "2029-02"),
  milestone("SOP, LORs and scholarship submissions", "2029-03"),
  milestone("Dissertation submission and viva", "2029-04"),
  milestone("Graduation and master's offer decision", "2029-05"),
];

const SEED_SUBJECTS_RAW = [
  { name: "Cell Biology", code: "BTC-101", semester: 1, credits: 4, kind: "theory_practical" as const, max_internal: 30, max_external: 70, status: "ongoing" as const, verification: "unverified" as const },
  { name: "Biochemistry", code: "BTC-102", semester: 1, credits: 4, kind: "theory_practical" as const, max_internal: 30, max_external: 70, status: "ongoing" as const, verification: "unverified" as const },
  { name: "Fundamentals of Biotechnology", code: "BTC-103", semester: 1, credits: 3, kind: "theory" as const, max_internal: 30, max_external: 70, status: "ongoing" as const, verification: "unverified" as const },
  { name: "Communication Skills", code: "BTC-104", semester: 1, credits: 2, kind: "theory" as const, max_internal: 30, max_external: 70, status: "ongoing" as const, verification: "unverified" as const },
];

const SEED_PROJECTS_RAW: Array<{
  name: string;
  tagline: string;
  status: "planned";
  languages: string;
  dataset_source: string;
  research_question: string;
  description: string;
  tasks: Array<[string, ProjectTaskType]>;
}> = [
  {
    name: "DNA Sequence Analyzer",
    tagline: "Read, validate and characterise nucleotide sequences",
    status: "planned",
    languages: "Python, Biopython, Streamlit",
    dataset_source: "NCBI RefSeq — sample FASTA records",
    research_question: "How do GC content, ORF density and codon usage differ across bacterial genomes?",
    description:
      "A command-line and web tool that ingests FASTA files, validates sequences, computes GC content, reverse complements, six-frame translation and ORFs, and exports a tidy summary table.",
    tasks: [
      ["Parse FASTA and validate nucleotide content", "milestone"],
      ["GC content, reverse complement, ORF detection", "task"],
      ["README with usage examples and screenshots", "readme"],
      ["Unit tests for sequence parsing edge cases", "testing"],
    ],
  },
  {
    name: "DNA Sequence Comparison",
    tagline: "Pairwise alignment and similarity scoring at scale",
    status: "planned",
    languages: "Python, Biopython",
    dataset_source: "NCBI BLAST sample queries and reference sequences",
    research_question: "Which alignment scoring scheme best separates orthologs from paralogs in short reads?",
    description:
      "Pairwise global and local alignment with configurable scoring matrices, identity scoring and a report comparing alignment strategies across a batch of sequences.",
    tasks: [
      ["Implement global and local alignment wrappers", "milestone"],
      ["Batch mode with similarity matrix output", "task"],
      ["Document scoring parameters", "docs"],
      ["Regression tests on known alignments", "testing"],
    ],
  },
  {
    name: "Protein Sequence Analysis",
    tagline: "Physicochemical properties and domain annotation",
    status: "planned",
    languages: "Python, Biopython, matplotlib",
    dataset_source: "UniProt reviewed entries",
    research_question: "How does hydrophobicity patterning predict transmembrane regions in unannotated proteins?",
    description:
      "Computes molecular weight, isoelectric point, amino-acid composition and hydropathy plots, then cross-checks predicted domains against UniProt annotation.",
    tasks: [
      ["Property calculations and hydropathy plot", "milestone"],
      ["Domain lookup against UniProt records", "task"],
      ["README with example protein walkthrough", "readme"],
      ["Validate against known pI values", "testing"],
    ],
  },
  {
    name: "Gene Expression Analysis",
    tagline: "From count matrix to interpretable expression patterns",
    status: "planned",
    languages: "R, tidyverse, ggplot2",
    dataset_source: "GEO series matrix — public expression dataset",
    research_question: "Which gene groups separate treated from control samples in a public expression dataset?",
    description:
      "Normalisation, filtering and exploratory analysis of a public expression matrix, with PCA, clustering and heatmaps, plus a reproducible analysis notebook.",
    tasks: [
      ["Load and normalise the count matrix", "milestone"],
      ["PCA, clustering and heatmap figures", "task"],
      ["Documented analysis notebook", "docs"],
      ["Sanity checks on sample metadata", "testing"],
    ],
  },
  {
    name: "RNA-seq Differential Expression Analysis",
    tagline: "DESeq2 workflow with diagnostics and enrichment",
    status: "planned",
    languages: "R, DESeq2, clusterProfiler",
    dataset_source: "GEO RNA-seq counts with paired metadata",
    research_question: "Which pathways are consistently enriched across replicates after treatment?",
    description:
      "End-to-end differential expression: QC, DESeq2 model fitting, shrinkage, volcano and MA plots, followed by over-representation analysis of significant genes.",
    tasks: [
      ["QC and count matrix assembly", "milestone"],
      ["DESeq2 model and result tables", "task"],
      ["Reproducible report with figures", "docs"],
      ["Check normalisation and dispersion fit", "testing"],
    ],
  },
  {
    name: "Machine Learning for Disease Classification",
    tagline: "Expression signatures that classify disease states",
    status: "planned",
    languages: "Python, scikit-learn, pandas",
    dataset_source: "Public disease expression dataset (GEO / TCGA)",
    research_question: "Can a small gene signature classify disease versus control with stable cross-validated accuracy?",
    description:
      "Feature selection, model comparison and nested cross-validation for disease classification, with calibration curves and a clear write-up of limitations.",
    tasks: [
      ["Feature selection and leakage-safe pipeline", "milestone"],
      ["Model comparison and calibration plots", "task"],
      ["Report with methodology and limitations", "docs"],
      ["Test the pipeline on a held-out split", "testing"],
    ],
  },
];

const SEED_SKILLS_RAW = [
  { name: "Python", category: "Programming", target_hours: 120, status: "in_progress" as const, notes: "CodeWithHarry Python course — chapters 1–3 completed." },
  { name: "R", category: "Programming", target_hours: 90, status: "not_started" as const, notes: null },
  { name: "NumPy", category: "Programming", target_hours: 40, status: "not_started" as const, notes: null },
  { name: "Pandas", category: "Programming", target_hours: 40, status: "not_started" as const, notes: null },
  { name: "Statistics", category: "Quantitative", target_hours: 80, status: "not_started" as const, notes: null },
  { name: "Linux & Bash", category: "Tooling", target_hours: 50, status: "not_started" as const, notes: null },
  { name: "Git & GitHub", category: "Tooling", target_hours: 40, status: "not_started" as const, notes: null },
  { name: "Biopython", category: "Bioinformatics", target_hours: 60, status: "not_started" as const, notes: null },
  { name: "BLAST & NCBI", category: "Bioinformatics", target_hours: 40, status: "not_started" as const, notes: null },
  { name: "Genomics & NGS", category: "Bioinformatics", target_hours: 100, status: "not_started" as const, notes: null },
  { name: "Transcriptomics / RNA-seq", category: "Bioinformatics", target_hours: 80, status: "not_started" as const, notes: null },
  { name: "Machine learning", category: "Computational", target_hours: 90, status: "not_started" as const, notes: null },
  { name: "Structural bioinformatics", category: "Bioinformatics", target_hours: 50, status: "not_started" as const, notes: null },
  { name: "Scientific writing", category: "Communication", target_hours: 40, status: "not_started" as const, notes: null },
];

const SEED_COURSES_RAW = [
  { title: "Python — CodeWithHarry course", provider: "YouTube", url: "https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg", skill: "Python", status: "in_progress" as const, progress: 0, hours: 0, notes: "Chapters 1–3 completed." },
  { title: "Python for Genomic Data Science", provider: "Coursera", url: "https://www.coursera.org/learn/python-genomics", skill: "Python", status: "planned" as const, progress: 0, hours: 0, notes: null },
  { title: "Bioinformatics Specialization", provider: "Coursera", url: "https://www.coursera.org/specializations/bioinformatics", skill: "Bioinformatics", status: "planned" as const, progress: 0, hours: 0, notes: null },
  { title: "R for Data Science (playlist)", provider: "YouTube", url: "https://www.youtube.com/watch?v=_V8eKsto3Ug", skill: "R", status: "planned" as const, progress: 0, hours: 0, notes: null },
  { title: "MIT 7.91J Foundations of Computational Biology", provider: "MIT OpenCourseWare", url: "https://ocw.mit.edu/courses/7-91j-foundations-of-computational-and-systems-biology-spring-2014/", skill: "Computational", status: "planned" as const, progress: 0, hours: 0, notes: null },
];

const SEED_INTERNSHIPS_RAW = [
  {
    title: "Summer 2027 research internship — genomics and computational biology",
    year: 2027,
    status: "not_started" as const,
    objectives: "Work on a real genome or transcriptome dataset, learn a production-grade analysis pipeline, and leave with a reference letter and a written report.",
    notes: "Target labs in Germany, Sweden and Finland. Start outreach in March 2027 with a one-page CV and a two-paragraph research interest statement.",
  },
  {
    title: "Summer 2028 research internship — transcriptomics or machine learning",
    year: 2028,
    status: "not_started" as const,
    objectives: "Contribute to a published study, present a poster or internal seminar, and secure a second recommendation letter for master's applications.",
    notes: "Build on the 2027 internship and the RNA-seq project. Outreach window: March–April 2028.",
  },
];

const SEED_UNIVERSITIES_RAW = [
  { name: "Saarland University", country: "Germany", programme: "M.Sc. Bioinformatics", url: "https://www.uni-saarland.de/en/study/programmes/master/bioinformatics.html", language: "English", duration: "2 years" },
  { name: "Freie Universität Berlin", country: "Germany", programme: "M.Sc. Bioinformatics", url: "https://www.fu-berlin.de/en/studium/studienangebot/master/bioinformatik/index.html", language: "English", duration: "2 years" },
  { name: "Uppsala University", country: "Sweden", programme: "M.Sc. Bioinformatics", url: "https://www.uu.se/en/study/programme/masters-programme-bioinformatics", language: "English", duration: "2 years" },
  { name: "Lund University", country: "Sweden", programme: "M.Sc. Bioinformatics", url: "https://www.lunduniversity.lu.se/lubas/i-uoh-lu-NABIF", language: "English", duration: "2 years" },
  { name: "University of Helsinki", country: "Finland", programme: "M.Sc. Bioinformatics", url: "https://www.helsinki.fi/en/degree-programmes", language: "English", duration: "2 years" },
  { name: "University of Turku", country: "Finland", programme: "M.Sc. Bioinformatics", url: "https://www.utu.fi/en/study-at-utu/masters-degree-programmes", language: "English", duration: "2 years" },
  { name: "KU Leuven", country: "Belgium", programme: "M.Sc. Bioinformatics", url: "https://www.kuleuven.be/programmes/master-bioinformatics", language: "English", duration: "2 years" },
  { name: "University of Bologna", country: "Italy", programme: "M.Sc. Bioinformatics", url: "https://corsi.unibo.it/2cycle/Bioinformatics", language: "English", duration: "2 years" },
  { name: "University of Groningen", country: "Netherlands", programme: "M.Sc. Bioinformatics", url: "https://www.rug.nl/masters/", language: "English", duration: "2 years" },
];

const SEED_SCHOLARSHIPS_RAW = [
  { name: "Erasmus Mundus Joint Master Scholarship", provider: "European Commission", country: "European Union", funding_type: "fully_funded" as const, url: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en", eligibility: "Verify against the specific joint master catalogue entry.", nationality: "Non-EU and EU applicants (verify per consortium)", tuition_coverage: "Verify", travel_funding: "Verify", status: "researching" as const },
  { name: "DAAD Study Scholarships — Master", provider: "DAAD", country: "Germany", funding_type: "partial" as const, url: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/", eligibility: "Verify on the DAAD scholarship database for your subject and country.", nationality: "International (verify)", tuition_coverage: "Verify", travel_funding: "Verify", status: "researching" as const },
  { name: "Swedish Institute Scholarships for Global Professionals", provider: "Swedish Institute", country: "Sweden", funding_type: "fully_funded" as const, url: "https://si.se/en/apply/scholarships/", eligibility: "Verify eligibility list and work-experience requirements on the official page.", nationality: "Selected countries (verify)", tuition_coverage: "Verify", travel_funding: "Verify", status: "researching" as const },
  { name: "Italian regional / DSU scholarship", provider: "Regional authorities (e.g. ERSU, DSU Toscana)", country: "Italy", funding_type: "partial" as const, url: "https://www.er-go.it/", eligibility: "Based on income and merit — verify rules for the region of the university.", nationality: "International (verify)", tuition_coverage: "Verify", travel_funding: "Verify", status: "researching" as const },
  { name: "Finnish university tuition-fee scholarship", provider: "University-specific", country: "Finland", funding_type: "tuition_only" as const, url: "https://www.studyinfinland.fi/funding-your-studies", eligibility: "Mostly awarded with admission — verify each university's scheme.", nationality: "Non-EU/EEA (verify)", tuition_coverage: "Verify", travel_funding: "Not included", status: "researching" as const },
  { name: "Holland Scholarship", provider: "Dutch universities", country: "Netherlands", funding_type: "partial" as const, url: "https://www.studyinnl.org/finances/nl-scholarship", eligibility: "Verify participating institutions and one-time grant amount.", nationality: "Non-EEA (verify)", tuition_coverage: "Partial", travel_funding: "Not included", status: "researching" as const },
  { name: "Science@Leuven Scholarship", provider: "KU Leuven", country: "Belgium", funding_type: "partial" as const, url: "https://wet.kuleuven.be/english/scienceatleuven", eligibility: "Verify faculty-specific conditions and deadlines.", nationality: "International (verify)", tuition_coverage: "Verify", travel_funding: "Not included", status: "researching" as const },
];

const SEED_PAPERS_RAW = [
  {
    title: "Moderated estimation of fold change and dispersion for RNA-seq data with DESeq2",
    authors: "Love MI, Huber W, Anders S",
    journal: "Genome Biology",
    year: 2014,
    doi: "10.1186/s13059-014-0550-8",
    area: "Transcriptomics",
    status: "to_read" as const,
    tags: "RNA-seq, differential expression, statistics",
    citation: "Love, M.I., Huber, W. & Anders, S. (2014). Moderated estimation of fold change and dispersion for RNA-seq data with DESeq2. Genome Biology, 15, 550.",
  },
  {
    title: "Highly accurate protein structure prediction with AlphaFold",
    authors: "Jumper J, Evans R, Pritzel A, et al.",
    journal: "Nature",
    year: 2021,
    doi: "10.1038/s41586-021-03819-2",
    area: "Structural bioinformatics",
    status: "to_read" as const,
    tags: "protein structure, deep learning, AlphaFold",
    citation: "Jumper, J., Evans, R., Pritzel, A., et al. (2021). Highly accurate protein structure prediction with AlphaFold. Nature, 596, 583–589.",
  },
  {
    title: "Biopython: freely available Python tools for computational molecular biology and bioinformatics",
    authors: "Cock PJA, Antao T, Chang JT, et al.",
    journal: "Bioinformatics",
    year: 2009,
    doi: "10.1093/bioinformatics/btp163",
    area: "Bioinformatics tooling",
    status: "to_read" as const,
    tags: "Biopython, Python, tooling",
    citation: "Cock, P.J.A., Antao, T., Chang, J.T., et al. (2009). Biopython: freely available Python tools for computational molecular biology and bioinformatics. Bioinformatics, 25(11), 1422–1423.",
  },
];

const SEED_HABITS_RAW = [
  { name: "Read one paper", streak: 0, target_per_week: 5, total_done: 0 },
  { name: "90 minutes of deep work", streak: 0, target_per_week: 6, total_done: 0 },
  { name: "Review notes before bed", streak: 0, target_per_week: 5, total_done: 0 },
  { name: "GitHub commit", streak: 0, target_per_week: 5, total_done: 0 },
];

const SEED_DEADLINES_RAW = [
  {
    title: "December 2026 end-semester examinations — Semester 1",
    type: "exam" as const,
    subject: "All Semester 1 subjects",
    status: "open" as const,
    priority: "high" as const,
    notes: "Exact dates not published yet. Add the timetable once it is announced.",
  },
];

const SEED_SETTINGS_RAW: Array<[string, string]> = [
  ["seed_version", SEED_VERSION],
  ["onboarding_completed", "false"],
  ["track_preset", "biotech"],
  ["start_year", "2026"],
  ["grading_scale", GRADING_SCALE_SEED],
  ["ielts_target", "7.5"],
  ["ielts_target_range", "7.0 – 7.5"],
  ["programme", "B.Sc. (Hons.) Biotechnology · 2026–2029"],
  ["degree", "B.Sc. (Hons.) Biotechnology"],
  ["university", "Your University"],
  ["location", "Your City, Country"],
  ["academic_year", "First year"],
  ["current_semester", "1"],
  ["duration", "3 years"],
  ["graduation", "2029"],
  ["minor", "Biotechnology"],
  ["lab_group", ""],
  ["cgpa_target", "9.0"],
  ["projects_target", "5–6"],
  ["internship_target", "2 summer research internships"],
  ["application_cycle", "2028–2029"],
  ["career_goal", "Fully funded master's degree abroad in Bioinformatics, focused on genomics and computational biology."],
  ["funding_requirement", "A scholarship that covers tuition fees and living expenses. A tuition-fee waiver alone is not sufficient."],
];

export function buildSeedData(): BioTrackData {
  const ts = nowIso();
  const base = { created_at: ts, updated_at: ts };

  const AppSetting: AppSetting[] = SEED_SETTINGS_RAW.map(([key, value]) => ({
    id: `set_${key}`,
    key,
    value,
    ...base,
  }));

  const Subject: Subject[] = SEED_SUBJECTS_RAW.map((s, i) => ({
    id: `sub_seed_${i + 1}`,
    ...s,
    internal_marks: null,
    external_marks: null,
    attendance_attended: null,
    attendance_held: null,
    exam_date: null,
    notes: null,
    ...base,
  }));

  const RoadmapTask: RoadmapTask[] = SEED_ROADMAP_RAW.map((r, i) => ({
    id: `rm_seed_${i + 1}`,
    ...r,
    ...base,
  }));

  const projects: Project[] = [];
  const ProjectTask: ProjectTask[] = [];
  SEED_PROJECTS_RAW.forEach((p, i) => {
    const projectId = `prj_seed_${i + 1}`;
    const { tasks, ...rest } = p;
    projects.push({
      id: projectId,
      ...rest,
      kind: "portfolio",
      verification: "unverified",
      publication_status: "none",
      ...base,
    });
    tasks.forEach(([title, type], j) => {
      ProjectTask.push({
        id: `ptk_seed_${i + 1}_${j + 1}`,
        project_id: projectId,
        title,
        type,
        done: false,
        due_date: null,
        notes: null,
        ...base,
      });
    });
  });

  const Skill: Skill[] = SEED_SKILLS_RAW.map((s, i) => ({
    id: `skl_seed_${i + 1}`,
    name: s.name,
    category: s.category,
    status: s.status,
    level: "beginner",
    progress: 0,
    hours: 0,
    target_hours: s.target_hours,
    quiz_score: null,
    practice_exercises: 0,
    revision_date: null,
    verification: "unverified",
    notes: s.notes,
    ...base,
  }));

  const Course: Course[] = SEED_COURSES_RAW.map((c, i) => ({
    id: `crs_seed_${i + 1}`,
    ...c,
    verification: "unverified",
    certificate_url: null,
    completed_on: null,
    ...base,
  }));

  const Internship: Internship[] = SEED_INTERNSHIPS_RAW.map((item, i) => ({
    id: `int_seed_${i + 1}`,
    ...item,
    organization: null,
    country: null,
    verification: "unverified",
    supervisor: null,
    start_date: null,
    end_date: null,
    stipend: null,
    duration: null,
    certificate_url: null,
    recommendation_url: null,
    ...base,
  }));

  const University: University[] = SEED_UNIVERSITIES_RAW.map((uni, i) => ({
    id: `uni_seed_${i + 1}`,
    ...uni,
    tuition: "Verify on the official programme page",
    living_cost: "Verify",
    eligibility: "Three-year bachelor's — verify credit equivalence on the official page",
    credits_required: "Verify",
    math_requirement: "Verify",
    cs_requirement: "Verify",
    ielts_requirement: "Verify",
    deadline: null,
    status: "researching",
    verified: false,
    notes: "Requirements not yet verified. Confirm on the official programme page before applying.",
    ...base,
  }));

  const Scholarship: Scholarship[] = SEED_SCHOLARSHIPS_RAW.map((sch, i) => ({
    id: `sch_seed_${i + 1}`,
    ...sch,
    monthly_allowance: null,
    window_open: null,
    window_close: null,
    documents: "Verify the required document list on the official page",
    recommendation_letters: "Verify",
    sop_notes: "Draft a research-focused statement of purpose once the programme is shortlisted",
    verification: "unverified",
    interview_date: null,
    result_date: null,
    notes: null,
    ...base,
  }));

  const Paper: Paper[] = SEED_PAPERS_RAW.map((p, i) => ({
    id: `ppr_seed_${i + 1}`,
    ...p,
    url: p.doi ? `https://doi.org/${p.doi}` : null,
    abstract: null,
    summary: null,
    methodology: null,
    findings: null,
    gap_notes: null,
    final_year_ref: false,
    ...base,
  }));

  const Habit: Habit[] = SEED_HABITS_RAW.map((h, i) => ({
    id: `hab_seed_${i + 1}`,
    ...h,
    last_done: null,
    history_dates: [],
    ...base,
  }));

  const Deadline: Deadline[] = SEED_DEADLINES_RAW.map((d, i) => ({
    id: `dl_seed_${i + 1}`,
    ...d,
    due_date: null,
    ...base,
  }));

  return {
    AppSetting,
    Subject,
    Deadline,
    RoadmapTask,
    Skill,
    Course,
    Project: projects,
    ProjectTask,
    Internship,
    ResearchContact: [],
    ResearchLog: [],
    Paper,
    University,
    Scholarship,
    IeltsRecord: [],
    StudySession: [],
    Habit,
    Document: [],
  };
}

export function createEmptyData(): BioTrackData {
  return {
    AppSetting: [],
    Subject: [],
    Deadline: [],
    RoadmapTask: [],
    Skill: [],
    Course: [],
    Project: [],
    ProjectTask: [],
    Internship: [],
    ResearchContact: [],
    ResearchLog: [],
    Paper: [],
    University: [],
    Scholarship: [],
    IeltsRecord: [],
    StudySession: [],
    Habit: [],
    Document: [],
  };
}

export function ensureUniqueId(prefix: string): string {
  return createId(prefix);
}
