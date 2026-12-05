import React from 'react';
import { MapPin, MessageSquare, Phone, Users, X } from 'lucide-react';
import { translateSkillLevel } from '../data/i18n';
import type { ChildRecord, Language, UserAccount } from '../types/skiSchool';

interface TeamContactsModalProps {
  users: UserAccount[];
  childrenList: ChildRecord[];
  currentUserId: string;
  lang: Language;
  onClose: () => void;
}

export const TeamContactsModal: React.FC<TeamContactsModalProps> = ({
  users,
  childrenList,
  currentUserId,
  lang,
  onClose,
}) => {
  const activeUsers = users.filter((u) => u.active);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 shadow-2xl">
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1B2B] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#EA580C] shrink-0" />
              <span>{lang === 'sl' ? 'Ekipa in številke učiteljev' : 'Instructor Team & Phones'}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'sl'
                ? 'Hiter klic ali SMS kolegom na smučišču ter pregled nivojev skupin.'
                : 'One-tap call or SMS colleagues on the slopes and check group levels.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100 pb-safe">
          {activeUsers.map((u) => {
            const count = childrenList.filter((c) => c.currentInstructorId === u.id).length;
            const isMe = u.id === currentUserId;
            return (
              <div
                key={u.id}
                className={`px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 ${
                  isMe ? 'bg-slate-50/80' : 'bg-white'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-extrabold text-[#0B1B2B] truncate">
                      {u.fullName}
                    </span>
                    {isMe && (
                      <span className="text-[11px] font-bold text-[#EA580C]">
                        ({lang === 'sl' ? 'vi' : 'you'})
                      </span>
                    )}
                    {u.role === 'MANAGER' ? (
                      <span className="text-xs font-bold text-slate-500">
                        · {lang === 'sl' ? 'Vodja šole' : 'Manager'}
                      </span>
                    ) : (
                      u.groupLevel && (
                        <span className="text-xs font-bold text-[#EA580C]">
                          · {lang === 'sl' ? 'Nivo' : 'Level'}: {translateSkillLevel(u.groupLevel, lang)}
                        </span>
                      )
                    )}
                  </div>

                  <div className="mt-0.5 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {u.currentSlope}
                    </span>
                    {u.role === 'UCITELJ' && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span>{u.groupName || 'Skupina'}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono tabular-nums font-bold text-[#0B1B2B]">
                          {count} {lang === 'sl' ? 'otrok' : 'kids'}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-500">
                    {u.phone}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`tel:${u.phone}`}
                    aria-label={`Call ${u.fullName}`}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#0B1B2B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-800 active:scale-[0.97] transition"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">{lang === 'sl' ? 'Pokliči' : 'Call'}</span>
                  </a>
                  <a
                    href={`sms:${u.phone}`}
                    aria-label={`SMS ${u.fullName}`}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 border border-slate-200 text-[#0B1B2B] inline-flex items-center justify-center hover:bg-slate-200/70 transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
