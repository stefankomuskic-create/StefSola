export type Language = 'sl' | 'en';

export type UserRole = 'MANAGER' | 'UCITELJ';

export type AttendanceStatus = 'Prijavljen' | 'Na snegu' | 'Predan staršem';

export type SkillLevel = 'Neznan' | 'Začetnik' | 'Plug' | 'Vzporedno' | 'Napredno';

export type AuditEventType = 'PREDAJA' | 'PREVZEM' | 'ODDAJA' | 'POSODOBITEV' | 'PLACILO';

export type ScheduleSlot = 'CEL_DAN' | 'DOPOLDAN' | 'POPOLDAN' | 'PO_URAH';

export type PaymentMethod = 'GOTOVINA' | 'KARTICA' | 'NAKAZILO' | 'NEPLACANO';

export interface SkiProject {
  id: string;
  name: string; // npr. "Šola Kranjska Gora", "Šola Golte", "Zimovanje februar"
  location: string; // npr. "Kranjska Gora", "Golte", "Krvavec"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  notes?: string;
}

export interface InstructorProjectAssignment {
  id: string;
  instructorId: string;
  projectId: string;
  location: string;
  dates: string[]; // Seznam ISO datumov (YYYY-MM-DD), ko je učitelj na tej lokaciji/projektu
}

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  pin: string;
  passwordHash?: string;
  pinHash?: string;
  fullName: string;
  role: UserRole;
  phone: string;
  currentSlope: string;
  groupName?: string;
  groupLevel?: SkillLevel;
  hourlyRateEur?: number;
  active: boolean;
}

export interface ChildRecord {
  id: string;
  fullName: string;
  age: number;
  birthDate: string; // YYYY-MM-DD (npr. 2019-03-14 -> prikazano 14mar 2019)
  projectId: string; // Povezava na SkiProject (določa dovoljeno lokacijo učiteljev)
  parentName: string;
  parentPhone: string;
  secondaryPhone: string;
  skillLevel: SkillLevel;
  rentalEquipment: boolean;
  medicalNote: string;
  chairliftEscort: boolean;
  diplomaNote: string;
  groupName: string;
  currentInstructorId: string; // prazno '' pomeni Nerazporejen
  currentInstructorName: string;
  status: AttendanceStatus;
  slopeLocation: string;
  checkInTime: string;
  checkOutTime: string;
  lastUpdated: string;
  // Koledar in termini otroka
  startDate: string; // YYYY-MM-DD (prikazano kot DDdec, DDjan)
  endDate: string; // YYYY-MM-DD (prikazano kot DDdec, DDjan)
  scheduleSlot: ScheduleSlot;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  // Managerski podatki (karta & plačilo / gotovina)
  paid: boolean;
  hasSkiPass: boolean;
  priceEur: number;
  paymentMethod: PaymentMethod;
  paidAt: string;
  paidByInstructorId: string;
  paidByInstructorName: string;
  paymentNote: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  childId: string;
  childName: string;
  fromInstructor: string;
  toInstructor: string;
  triggeredBy: string;
  note: string;
  eventType: AuditEventType;
  synced: boolean;
}

export interface DailyGroupSubstitution {
  id: string;
  dateIso: string; // YYYY-MM-DD
  projectId: string; // Project ID or 'ALL'
  fromInstructorId: string;
  fromInstructorName: string;
  toInstructorId: string;
  toInstructorName: string;
  childIds: string[]; // Empty array means all children of fromInstructor in projectId on dateIso
  reason: string;
  createdAt: string;
  createdBy: string;
}

export interface OfflineQueueItem {
  id: string;
  action:
    | 'handover'
    | 'checkin'
    | 'checkout'
    | 'update_progress'
    | 'update_schedule'
    | 'update_zone'
    | 'upsert_child'
    | 'upsert_user'
    | 'remove_user'
    | 'swap_group_instructor'
    | 'import_children'
    | 'cash_payment'
    | 'upsert_project'
    | 'delete_project'
    | 'upsert_assignment';
  payload: Record<string, unknown>;
  createdAt: string;
  summarySl: string;
  summaryEn: string;
}

export interface SchoolConfig {
  gasWebAppUrl: string;
  appSecret: string;
  managerPhone: string;
  rescuePhone: string;
  resortName: string;
  checkoutAlertHour: number;
  productionMode?: boolean;
}

export interface SkiSchoolDatabase {
  projects: SkiProject[];
  assignments: InstructorProjectAssignment[];
  substitutions: DailyGroupSubstitution[];
  users: UserAccount[];
  children: ChildRecord[];
  history: AuditEvent[];
  queue: OfflineQueueItem[];
  lastSyncedAt: string | null;
}
