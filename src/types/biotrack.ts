export type VerificationStatus = "unverified" | "awaiting_verification" | "verified";

export interface BaseRecord {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface AppSetting extends BaseRecord {
  key: string;
  value: string;
}

export type SubjectStatus = "upcoming" | "ongoing" | "completed" | "backlog";
export type SubjectKind = "theory" | "practical" | "theory_practical";

export interface Subject extends BaseRecord {
  name: string;
  code?: string;
  semester: number;
  credits: number;
  kind?: SubjectKind;
  internal_marks?: number | null;
  external_marks?: number | null;
  max_internal: number;
  max_external: number;
  attendance_attended?: number | null;
  attendance_held?: number | null;
  exam_date?: string | null;
  improvement_attempt?: boolean;
  previous_grade?: string | null;
  status: SubjectStatus;
  verification: VerificationStatus;
  notes?: string | null;
}

export type DeadlineType = "assignment" | "lab" | "exam" | "application" | "other";

export interface Deadline extends BaseRecord {
  title: string;
  type: DeadlineType;
  subject?: string | null;
  due_date?: string | null;
  status: "open" | "done";
  priority?: "high" | "medium" | "low";
  notes?: string | null;
}

export type RoadmapPriority = "high" | "medium" | "low";
export type RoadmapStatus = "todo" | "in_progress" | "done";
export type RoadmapRecurring = "none" | "weekly" | "monthly";

export interface RoadmapTask extends BaseRecord {
  title: string;
  month: string; // YYYY-MM
  week?: number | null;
  track: string;
  priority: RoadmapPriority;
  status: RoadmapStatus;
  progress?: number | null; // Optional 0–100% partial completion
  estimated_hours: number;
  actual_hours?: number | null;
  notes?: string | null;
  resource_url?: string | null;
  due_date?: string | null;
  revision_date?: string | null;
  recurring?: RoadmapRecurring;
  custom?: boolean;
}

export type SkillStatus = "not_started" | "in_progress" | "completed";
export type SkillLevel = "beginner" | "intermediate" | "advanced";

export interface Skill extends BaseRecord {
  name: string;
  category: string;
  status: SkillStatus;
  level: SkillLevel;
  progress: number;
  hours: number;
  target_hours: number;
  practice_exercises?: number | null;
  quiz_score?: number | null;
  revision_date?: string | null;
  verification: VerificationStatus;
  notes?: string | null;
}

export type CourseStatus = "planned" | "in_progress" | "completed";

export interface Course extends BaseRecord {
  title: string;
  provider: string;
  url?: string | null;
  skill?: string | null;
  status: CourseStatus;
  verification: VerificationStatus;
  progress: number;
  hours: number;
  certificate_url?: string | null;
  completed_on?: string | null;
  notes?: string | null;
}

export type ProjectKind = "portfolio" | "final_year";
export type ProjectStatus = "planned" | "in_progress" | "blocked" | "completed";
export type PublicationStatus = "none" | "draft" | "submitted" | "published";

export interface Project extends BaseRecord {
  name: string;
  tagline?: string | null;
  kind: ProjectKind;
  status: ProjectStatus;
  verification: VerificationStatus;
  description?: string | null;
  repo_url?: string | null;
  languages?: string | null;
  dataset_source?: string | null;
  research_question?: string | null;
  results_notes?: string | null;
  readme_notes?: string | null;
  testing_notes?: string | null;
  publication_status?: PublicationStatus;
  // Final-year dissertation fields
  proposal?: string | null;
  objectives?: string | null;
  literature_review?: string | null;
  methodology?: string | null;
  chapters?: string | null;
  supervisor?: string | null;
  supervisor_email?: string | null;
  citations?: string | null;
  presentation_notes?: string | null;
  viva_notes?: string | null;
  viva_date?: string | null;
  submission_deadline?: string | null;
  // Optional cached GitHub metadata
  github_stars?: number | null;
  github_forks?: number | null;
  github_language?: string | null;
  github_updated_at?: string | null;
  github_open_issues?: number | null;
}

export type ProjectTaskType = "milestone" | "task" | "readme" | "testing" | "docs";

export interface ProjectTask extends BaseRecord {
  project_id: string;
  title: string;
  type: ProjectTaskType;
  done: boolean;
  due_date?: string | null;
  notes?: string | null;
}

export type InternshipStatus =
  | "not_started"
  | "goal"
  | "researching"
  | "applied"
  | "interview"
  | "offer"
  | "completed";

export interface Internship extends BaseRecord {
  title: string;
  year: number;
  organization?: string | null;
  country?: string | null;
  status: InternshipStatus;
  verification: VerificationStatus;
  supervisor?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  stipend?: string | null;
  duration?: string | null;
  objectives?: string | null;
  certificate_url?: string | null;
  recommendation_url?: string | null;
  notes?: string | null;
}

export type ResearchContactKind = "professor" | "lab" | "institution";
export type ResearchContactStatus =
  | "researching"
  | "contacted"
  | "replied"
  | "interview"
  | "offer"
  | "rejected";

export interface ResearchContact extends BaseRecord {
  name: string;
  kind: ResearchContactKind;
  institution?: string | null;
  country?: string | null;
  research_interests?: string | null;
  lab_url?: string | null;
  email?: string | null;
  deadline?: string | null;
  status: ResearchContactStatus;
  follow_up?: string | null;
  interview_date?: string | null;
  stipend?: string | null;
  duration?: string | null;
  objectives?: string | null;
  cv_url?: string | null;
  cover_letter_url?: string | null;
  notes?: string | null;
}

export interface ResearchLog extends BaseRecord {
  internship_id: string;
  date: string;
  hours: number;
  entry: string;
}

export type PaperStatus = "to_read" | "reading" | "read" | "summarised";

export interface Paper extends BaseRecord {
  title: string;
  authors?: string | null;
  journal?: string | null;
  year?: number | null;
  doi?: string | null;
  url?: string | null;
  area?: string | null;
  abstract?: string | null;
  summary?: string | null;
  methodology?: string | null;
  findings?: string | null;
  gap_notes?: string | null;
  status: PaperStatus;
  tags?: string | null;
  citation?: string | null;
  final_year_ref?: boolean;
}

export type UniversityStatus =
  | "researching"
  | "preparing"
  | "submitted"
  | "interview"
  | "admitted"
  | "rejected";

export interface University extends BaseRecord {
  name: string;
  country: string;
  programme: string;
  duration?: string | null;
  language?: string | null;
  tuition?: string | null;
  living_cost?: string | null;
  deadline?: string | null;
  url?: string | null;
  eligibility?: string | null;
  credits_required?: string | null;
  math_requirement?: string | null;
  cs_requirement?: string | null;
  ielts_requirement?: string | null;
  status: UniversityStatus;
  verified: boolean;
  notes?: string | null;
}

export type FundingType = "fully_funded" | "tuition_only" | "partial";
export type ScholarshipStatus =
  | "researching"
  | "preparing"
  | "submitted"
  | "interview"
  | "awarded"
  | "rejected";

export interface Scholarship extends BaseRecord {
  name: string;
  provider?: string | null;
  country?: string | null;
  funding_type: FundingType;
  eligibility?: string | null;
  nationality?: string | null;
  tuition_coverage?: string | null;
  monthly_allowance?: number | null;
  travel_funding?: string | null;
  window_open?: string | null;
  window_close?: string | null;
  documents?: string | null;
  recommendation_letters?: string | null;
  sop_notes?: string | null;
  status: ScholarshipStatus;
  verification: VerificationStatus;
  interview_date?: string | null;
  result_date?: string | null;
  url?: string | null;
  notes?: string | null;
}

export type IeltsKind = "practice" | "mock" | "real_test";

export interface IeltsRecord extends BaseRecord {
  kind: IeltsKind;
  date: string;
  listening?: number | null;
  reading?: number | null;
  writing_task1?: number | null;
  writing_task2?: number | null;
  writing?: number | null;
  speaking?: number | null;
  vocabulary_notes?: string | null;
  target?: number | null;
  verification: VerificationStatus;
  notes?: string | null;
}

export interface StudySession extends BaseRecord {
  minutes: number;
  focus: string;
  kind: "pomodoro" | "deep_work" | "manual";
  date: string;
  notes?: string | null;
}

export interface Habit extends BaseRecord {
  name: string;
  streak: number;
  target_per_week: number;
  last_done?: string | null;
  total_done: number;
  history_dates?: string[];
}

export type DocumentCategory =
  | "marksheet"
  | "transcript"
  | "bonafide"
  | "certificate"
  | "cv"
  | "sop"
  | "recommendation"
  | "ielts"
  | "passport"
  | "report"
  | "application"
  | "other";

export interface VaultDocument extends BaseRecord {
  title: string;
  category: DocumentCategory;
  file_name?: string | null;
  file_size?: number | null;
  mime_type?: string | null;
  has_blob?: boolean;
  file_uri?: string | null;
  issued_on?: string | null;
  notes?: string | null;
  verification?: VerificationStatus;
}

export interface GradingStep {
  grade: string;
  min: number;
  points: number;
}

export interface BioTrackData {
  AppSetting: AppSetting[];
  Subject: Subject[];
  Deadline: Deadline[];
  RoadmapTask: RoadmapTask[];
  Skill: Skill[];
  Course: Course[];
  Project: Project[];
  ProjectTask: ProjectTask[];
  Internship: Internship[];
  ResearchContact: ResearchContact[];
  ResearchLog: ResearchLog[];
  Paper: Paper[];
  University: University[];
  Scholarship: Scholarship[];
  IeltsRecord: IeltsRecord[];
  StudySession: StudySession[];
  Habit: Habit[];
  Document: VaultDocument[];
}

export type EntityName = keyof BioTrackData;

export interface BioTrackBackup {
  schemaVersion: number;
  schema_version: number;
  app: "BioTrack";
  exported_at: string;
  data: BioTrackData;
}

export type RouteId =
  | "dashboard"
  | "academics"
  | "roadmap"
  | "skills"
  | "projects"
  | "research"
  | "papers"
  | "discover"
  | "tools"
  | "study-abroad"
  | "scholarships"
  | "ielts"
  | "planner"
  | "documents"
  | "final-year"
  | "settings";

export interface DashboardWidgetConfig {
  id: string;
  label: string;
  visible: boolean;
}
