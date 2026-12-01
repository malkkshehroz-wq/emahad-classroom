import React, { createContext, useContext } from 'react';
import { I18N } from '../data';
import {
  AuthUser,
  BlogPost,
  ChatThread,
  ColorThemeId,
  Course,
  HeroBannerConfig,
  LangCode,
  LiveClass,
  Payment,
  PortalMode,
  RoleModuleAccess,
  Student,
  Teacher,
  ThemeMode,
  UserRole,
} from '../types';

export interface AppContextValue {
  portal: PortalMode;
  setPortal: React.Dispatch<React.SetStateAction<PortalMode>>;
  currentUser: AuthUser | null;
  loginUser: (user: AuthUser, targetPortal?: PortalMode) => void;
  logoutUser: () => void;
  heroBanner: HeroBannerConfig;
  setHeroBanner: React.Dispatch<React.SetStateAction<HeroBannerConfig>>;
  roleAccess: Record<'teacher' | 'student', RoleModuleAccess>;
  setRoleAccess: React.Dispatch<React.SetStateAction<Record<'teacher' | 'student', RoleModuleAccess>>>;
  userAccessOverrides: Record<string, Partial<RoleModuleAccess>>;
  setUserAccessOverrides: React.Dispatch<React.SetStateAction<Record<string, Partial<RoleModuleAccess>>>>;
  getEffectiveAccess: (role: UserRole, profileId?: string) => RoleModuleAccess;
  route: string;
  navigate: (r: string) => void;
  lang: LangCode;
  setLang: React.Dispatch<React.SetStateAction<LangCode>>;
  t: (typeof I18N)['en'];
  theme: ThemeMode;
  setTheme: React.Dispatch<React.SetStateAction<ThemeMode>>;
  colorTheme: ColorThemeId;
  setColorTheme: React.Dispatch<React.SetStateAction<ColorThemeId>>;
  teachers: Teacher[];
  setTeachers: React.Dispatch<React.SetStateAction<Teacher[]>>;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  classes: LiveClass[];
  payments: Payment[];
  chats: ChatThread[];
  setChats: React.Dispatch<React.SetStateAction<ChatThread[]>>;
  blogs: BlogPost[];
  addToast: (msg: string) => void;
  selectedCourseId: string;
  setSelectedCourseId: React.Dispatch<React.SetStateAction<string>>;
  selectedTeacherId: string;
  setSelectedTeacherId: React.Dispatch<React.SetStateAction<string>>;
  activeClassId: string;
  setActiveClassId: React.Dispatch<React.SetStateAction<string>>;
  classroomReturnPortal: PortalMode;
  setClassroomReturnPortal: React.Dispatch<React.SetStateAction<PortalMode>>;
  enrolledIds: string[];
  toggleEnroll: (cid: string) => void;
  openTrialModal: (title: string) => void;
}

export const AppCtx = createContext<AppContextValue | null>(null);

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used inside AppCtx.Provider');
  return ctx;
};
