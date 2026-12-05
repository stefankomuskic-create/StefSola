export type Language = 'sl' | 'en';

export type UserRole = 'MANAGER' | 'UCITELJ';

export type AttendanceStatus = 'Prijavljen' | 'Na snegu' | 'Predan staršem';

export type SkillLevel = 'Neznan' | 'Začetnik' | 'Plug' | 'Vzporedno' | 'Napredno';

export type AuditEventType = 'PREDAJA' | 'PREVZEM' | 'ODDAJA' | 'POSODOBITEV' | 'PLACILO';

export type ScheduleSlot = 'CEL_DAN' | 'DOPOLDAN' | 'POPOLDAN' | 'PO_URAH';

export type PaymentMethod = 'GOTOVINA' | 'KARTICA' | 'NAKAZILO' | 'NEPLACANO';

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  pin: string;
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
  startDate: string; // YYYY-MM-DD (prikazano kot DD MM)
  endDate: string; // YYYY-MM-DD (prikazano kot DD MM)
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
    | 'import_children'
    | 'cash_payment';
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
}

export interface SkiSchoolDatabase {
  users: UserAccount[];
  children: ChildRecord[];
  history: AuditEvent[];
  queue: OfflineQueueItem[];
  lastSyncedAt: string | null;
}
